// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { testApiProfileConnection } from "./agent-runner";
import type CollabAnnotationsPlugin from "./main";
import { categoryToLabel } from "./parser";
import {
  ALL_CATEGORIES,
  ApiProfile,
  DEFAULT_AGENT_SYSTEM_PROMPT,
  ThreadCategory,
  WebSearchProvider,
} from "./types";

function makeProfileId(): string {
  return `prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface QuickPresetTemplate {
  label: string;
  name: string;
  baseUrl: string;
  model: string;
  sendImages: boolean;
}

const QUICK_API_TEMPLATES: QuickPresetTemplate[] = [
  {
    label: "+ DeepSeek",
    name: "DeepSeek V3",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    sendImages: false,
  },
  {
    label: "+ Gemini Flash",
    name: "Gemini 2.5 Flash",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
    sendImages: true,
  },
  {
    label: "+ 通义千问",
    name: "Qwen Plus",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
    sendImages: false,
  },
  {
    label: "+ Ollama 本地",
    name: "Ollama 本地",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:7b",
    sendImages: false,
  },
];

export class CollabAnnotationsSettingTab extends PluginSettingTab {
  private readonly plugin: CollabAnnotationsPlugin;

  constructor(app: App, plugin: CollabAnnotationsPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("ca-settings");

    const s = this.plugin.settings;

    containerEl.createEl("h2", { text: "协作批注与即时伴聊（v2.1）" });

    // --- 1. Instant Chat & Autonomous Tools ---
    new Setting(containerEl)
      .setName("即时伴聊与自主检索工具")
      .setDesc("划词或框选后直接在原文旁展开流式对话，按需自动查全库笔记与联网检索，仅将干净结论落盘到 Markdown Callout。")
      .setHeading();

    new Setting(containerEl)
      .setName("默认开启即时伴聊")
      .setDesc("开启后，新建批注或追问将立刻发起流式回复；关闭则仅做静默笔记（输入 @AI 或 @CLI 时单次触发）。")
      .addToggle((toggle) =>
        toggle.setValue(s.autoInstantReply).onChange(async (val) => {
          s.autoInstantReply = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("启用全库笔记自主检索（search_vault / read_note）")
      .setDesc("模型判断需要前置概念或跨笔记核对时，自动搜索并按行号局部读取相关笔记。")
      .addToggle((toggle) =>
        toggle.setValue(s.enableVaultSearchTool).onChange(async (val) => {
          s.enableVaultSearchTool = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("启用自主联网检索（search_web）")
      .setDesc("遇到库外最新概念或文献核实时，由模型按需发起联网检索；浮窗内也可单轮开关。")
      .addToggle((toggle) =>
        toggle.setValue(s.enableWebSearchTool).onChange(async (val) => {
          s.enableWebSearchTool = val;
          await this.plugin.saveSettings();
          this.display();
        })
      );

    if (s.enableWebSearchTool) {
      new Setting(containerEl)
        .setName("联网检索引擎")
        .setDesc("默认免费组合使用 OpenAlex 学术 + Wikipedia + DuckDuckGo（零配置）；如需深度网页搜索可选 Tavily 或博查。")
        .addDropdown((dd) =>
          dd
            .addOption("free", "免费学术与百科组合（默认，无需 Key）")
            .addOption("tavily", "Tavily Search API（需 Key）")
            .addOption("bocha", "博查中文 Web Search（需 Key）")
            .setValue(s.webSearchProvider)
            .onChange(async (val) => {
              s.webSearchProvider = val as WebSearchProvider;
              await this.plugin.saveSettings();
              this.display();
            })
        );

      if (s.webSearchProvider !== "free") {
        new Setting(containerEl)
          .setName(`${s.webSearchProvider === "tavily" ? "Tavily" : "博查 Bocha"} API Key`)
          .setDesc("遵循下方「在磁盘中记住 API Key」策略，关闭记忆时仅本次会话有效。")
          .addText((text) => {
            text.inputEl.type = "password";
            text.inputEl.autocomplete = "off";
            text
              .setPlaceholder("填写对应搜索引擎的 API Key")
              .setValue(s.webSearchApiKey)
              .onChange(async (val) => {
                s.webSearchApiKey = val.trim();
                await this.plugin.saveSettings();
              });
          });
      }
    }

    new Setting(containerEl)
      .setName("单轮最大自主检索次数")
      .setDesc("限制模型每轮最多发起几次工具调用（默认 3 次），兼顾准确度与低 Token 成本。")
      .addText((text) => {
        text.inputEl.type = "number";
        text.setValue(String(s.maxToolRounds)).onChange(async (val) => {
          const n = parseInt(val, 10);
          if (Number.isFinite(n) && n >= 1 && n <= 5) {
            s.maxToolRounds = n;
            await this.plugin.saveSettings();
          }
        });
      });

    new Setting(containerEl)
      .setName("落盘回复末尾附加单行参考来源")
      .setDesc("将检索命中的库内双链与网页链接压缩为末尾一行 `*参考来源：...*`，思考过程仅在面板中可折叠查看，不污染笔记。")
      .addToggle((toggle) =>
        toggle.setValue(s.appendSourcesLine).onChange(async (val) => {
          s.appendSourcesLine = val;
          await this.plugin.saveSettings();
        })
      );

    // --- 2. Multi-Model Shared API Profiles ---
    new Setting(containerEl)
      .setName("多模型预设中心（与文献伴读插件自动共享）")
      .setDesc(
        "自由添加高性价比 OpenAI 兼容 API（如 DeepSeek、Gemini Flash、通义千问、Ollama）或本地 CLI（claude / codex）。「文献管理与阅读」插件会自动复用这里的模型预设。"
      )
      .setHeading();

    new Setting(containerEl)
      .setName("在磁盘中记住 API Key")
      .setDesc("开启后保存于插件 data.json（请勿将 data.json 提交至公开仓库）；关闭则仅本次会话有效。")
      .addToggle((toggle) =>
        toggle.setValue(s.rememberApiKey).onChange(async (val) => {
          s.rememberApiKey = val;
          await this.plugin.saveSettings();
        })
      );

    // Quick-add preset template strip
    const tplWrap = containerEl.createDiv({ cls: "ca-settings-templates" });
    tplWrap.createSpan({ cls: "ca-settings-tpl-label", text: "一键添加常用预设：" });
    const tplRow = tplWrap.createDiv({ cls: "ca-settings-tpl-row" });

    for (const tpl of QUICK_API_TEMPLATES) {
      const btn = tplRow.createEl("button", {
        cls: "ca-settings-tpl-btn",
        text: tpl.label,
        attr: { type: "button" },
      });
      btn.addEventListener("click", async () => {
        const p: ApiProfile = {
          id: makeProfileId(),
          name: tpl.name,
          mode: "openai-api",
          baseUrl: tpl.baseUrl,
          apiKey: "",
          model: tpl.model,
          sendImages: tpl.sendImages,
          cliCommand: "",
          cliArgs: "",
          timeoutSeconds: 90,
        };
        s.apiProfiles.push(p);
        if (!s.activeProfileId) s.activeProfileId = p.id;
        await this.plugin.saveSettings();
        this.display();
      });
    }

    const customApiBtn = tplRow.createEl("button", {
      cls: "ca-settings-tpl-btn",
      text: "+ 自定义 API",
      attr: { type: "button" },
    });
    customApiBtn.addEventListener("click", async () => {
      const p: ApiProfile = {
        id: makeProfileId(),
        name: `自定义 API ${s.apiProfiles.length + 1}`,
        mode: "openai-api",
        baseUrl: "https://api.openai.com/v1",
        apiKey: "",
        model: "",
        sendImages: true,
        cliCommand: "",
        cliArgs: "",
        timeoutSeconds: 90,
      };
      s.apiProfiles.push(p);
      if (!s.activeProfileId) s.activeProfileId = p.id;
      await this.plugin.saveSettings();
      this.display();
    });

    const claudeCliBtn = tplRow.createEl("button", {
      cls: "ca-settings-tpl-btn",
      text: "+ Claude Code (本地)",
      attr: { type: "button", title: "直接调用本机已安装的 Claude Code CLI 读库并流式回复" },
    });
    claudeCliBtn.addEventListener("click", async () => {
      const p: ApiProfile = {
        id: makeProfileId(),
        name: "Claude Code 本地",
        mode: "local-cli",
        baseUrl: "",
        apiKey: "",
        model: "",
        sendImages: false,
        cliCommand: "claude",
        cliArgs: "-p --output-format text",
        timeoutSeconds: 180,
      };
      s.apiProfiles.push(p);
      if (!s.activeProfileId) s.activeProfileId = p.id;
      await this.plugin.saveSettings();
      this.display();
    });

    const codexCliBtn = tplRow.createEl("button", {
      cls: "ca-settings-tpl-btn",
      text: "+ Codex CLI (本地)",
      attr: { type: "button", title: "直接调用本机已安装的 OpenAI Codex CLI 读库并流式回复（兼容非 Git 知识库）" },
    });
    codexCliBtn.addEventListener("click", async () => {
      const p: ApiProfile = {
        id: makeProfileId(),
        name: "Codex 本地",
        mode: "local-cli",
        baseUrl: "",
        apiKey: "",
        model: "",
        sendImages: false,
        cliCommand: "codex",
        cliArgs: "exec --skip-git-repo-check --color never -s read-only -",
        timeoutSeconds: 180,
      };
      s.apiProfiles.push(p);
      if (!s.activeProfileId) s.activeProfileId = p.id;
      await this.plugin.saveSettings();
      this.display();
    });

    if (s.apiProfiles.length === 0) {
      containerEl.createDiv({
        cls: "ca-settings-empty-profiles",
        text: "当前未配置内置模型预设。点击上方任意模板填入 API Key 即可体验 1 秒级流式伴聊。",
      });
    } else {
      for (let i = 0; i < s.apiProfiles.length; i++) {
        this.renderProfileCard(containerEl, s.apiProfiles[i], i);
      }
    }

    new Setting(containerEl)
      .setName("上下文提取行数半径")
      .setDesc("发送批注前后各多少行原文（含自动展开的周边双链卡片摘要，默认 25 行）。")
      .addText((text) => {
        text.inputEl.type = "number";
        text.setValue(String(s.contextLinesRadius)).onChange(async (val) => {
          const n = parseInt(val, 10);
          if (Number.isFinite(n) && n >= 5 && n <= 120) {
            s.contextLinesRadius = n;
            await this.plugin.saveSettings();
          }
        });
      });

    new Setting(containerEl)
      .setName("内置 Agent 系统提示词")
      .setDesc("控制回答风格、实事求是边界与 Obsidian 数学公式规范。")
      .addTextArea((ta) => {
        ta.inputEl.rows = 5;
        ta.inputEl.addClass("ca-settings-textarea");
        ta.setValue(s.agentSystemPrompt).onChange(async (val) => {
          s.agentSystemPrompt = val.trim() || DEFAULT_AGENT_SYSTEM_PROMPT;
          await this.plugin.saveSettings();
        });
      });

    // --- 3. Collaboration & Display ---
    new Setting(containerEl).setName("协作与交互").setHeading();

    new Setting(containerEl)
      .setName("默认署名（作者昵称）")
      .addText((text) =>
        text
          .setPlaceholder("我")
          .setValue(s.authorName)
          .onChange(async (val) => {
            s.authorName = val.trim() || "我";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("内置 Agent 回复署名")
      .addText((text) =>
        text
          .setPlaceholder("Agent")
          .setValue(s.agentDisplayName)
          .onChange(async (val) => {
            s.agentDisplayName = val.trim() || "Agent";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("新建批注默认分类")
      .addDropdown((dd) => {
        for (const cat of ALL_CATEGORIES) {
          dd.addOption(cat, categoryToLabel(cat));
        }
        dd.setValue(s.defaultCategory).onChange(async (val) => {
          s.defaultCategory = val as ThreadCategory;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("新建批注 Callout 默认折叠")
      .setDesc("开启后使用 `> [!comment]-` 默认折叠；关闭则默认展开。")
      .addToggle((toggle) =>
        toggle.setValue(s.defaultCollapsed).onChange(async (val) => {
          s.defaultCollapsed = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("划词后显示悬浮「批注」按钮")
      .addToggle((toggle) =>
        toggle.setValue(s.showFloatingButton).onChange(async (val) => {
          s.showFloatingButton = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("悬停高亮块显示批注预览气泡")
      .addToggle((toggle) =>
        toggle.setValue(s.enableHoverPreview).onChange(async (val) => {
          s.enableHoverPreview = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("阅读视图划词启用右键批注菜单")
      .addToggle((toggle) =>
        toggle.setValue(s.enableReadingContextMenu).onChange(async (val) => {
          s.enableReadingContextMenu = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("同步在 Markdown 原文插入 ==高亮== 语法")
      .setDesc("默认关闭以保护 LaTeX 公式与双链。")
      .addToggle((toggle) =>
        toggle.setValue(s.wrapMarkdownHighlight).onChange(async (val) => {
          s.wrapMarkdownHighlight = val;
          await this.plugin.saveSettings();
        })
      );

    // --- 4. PDF Companion & Region Crop ---
    new Setting(containerEl).setName("PDF 伴随笔记与框选截图").setHeading();

    new Setting(containerEl)
      .setName("PDF 伴随批注文件后缀")
      .setDesc("默认“ 批注”，自动禁用下划线。")
      .addText((text) =>
        text
          .setPlaceholder(" 批注")
          .setValue(s.pdfCompanionSuffix)
          .onChange(async (val) => {
            s.pdfCompanionSuffix = (val || " 批注").replace(/_/g, " ");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("PDF 伴随批注目录（留空则放 PDF 同目录）")
      .addText((text) =>
        text
          .setPlaceholder("留空 = 与 PDF 同目录")
          .setValue(s.pdfCompanionFolder)
          .onChange(async (val) => {
            s.pdfCompanionFolder = val.trim().replace(/_/g, "-");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("PDF 框选截图存放目录")
      .addText((text) =>
        text
          .setPlaceholder("批注附件")
          .setValue(s.attachmentFolder)
          .onChange(async (val) => {
            s.attachmentFolder = (val.trim() || "批注附件").replace(/_/g, "-");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("PDF 矩形框选快捷修饰键")
      .addDropdown((dd) =>
        dd
          .addOption("alt", "Alt + 拖拽（推荐）")
          .addOption("shift", "Shift + 拖拽")
          .addOption("ctrl", "Ctrl / Cmd + 拖拽")
          .setValue(s.pdfRectModifier)
          .onChange(async (val) => {
            s.pdfRectModifier = val as "alt" | "shift" | "ctrl";
            await this.plugin.saveSettings();
          })
      );

    // --- 5. External Agent Channel & Export ---
    new Setting(containerEl).setName("外部 Agent 通道与导出").setHeading();

    new Setting(containerEl)
      .setName("自动维护全库待回复批注索引")
      .addToggle((toggle) =>
        toggle.setValue(s.enableInboxFile).onChange(async (val) => {
          s.enableInboxFile = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("待办索引文件路径")
      .addText((text) =>
        text
          .setPlaceholder("视图/批注待办索引.md")
          .setValue(s.inboxFilePath)
          .onChange(async (val) => {
            s.inboxFilePath = (val.trim() || "视图/批注待办索引.md").replace(/_/g, "-");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("默认汇总报告导出路径")
      .addText((text) =>
        text
          .setPlaceholder("视图/批注汇总报告.md")
          .setValue(s.exportDefaultPath)
          .onChange(async (val) => {
            s.exportDefaultPath = (val.trim() || "视图/批注汇总报告.md").replace(/_/g, "-");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("自动补齐知识库 YAML 契约头")
      .addToggle((toggle) =>
        toggle.setValue(s.useVaultContractFrontmatter).onChange(async (val) => {
          s.useVaultContractFrontmatter = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("立即重新扫描全库并更新索引")
      .addButton((btn) =>
        btn.setButtonText("立即同步").onClick(async () => {
          await this.plugin.rebuildAndSyncInbox();
          new Notice("已完成全库批注扫描与索引更新。");
        })
      );
  }

  private renderProfileCard(containerEl: HTMLElement, profile: ApiProfile, idx: number): void {
    const s = this.plugin.settings;
    const isDefault = s.activeProfileId === profile.id;
    const card = containerEl.createDiv({
      cls: `ca-profile-card ${isDefault ? "is-default" : ""}`,
    });

    const headSetting = new Setting(card)
      .setName(`${profile.name} · ${profile.mode === "openai-api" ? "API" : "本地 CLI"}`)
      .addButton((btn) =>
        btn
          .setButtonText(isDefault ? "当前默认" : "设为默认")
          .setDisabled(isDefault)
          .onClick(async () => {
            s.activeProfileId = profile.id;
            await this.plugin.saveSettings();
            this.display();
          })
      )
      .addButton((btn) =>
        btn.setButtonText("测试流式连接").onClick(async () => {
          btn.setDisabled(true);
          btn.setButtonText("测试中…");
          resultEl.setText("正在验证流式接口连接…");
          try {
            const reply = await testApiProfileConnection(this.app, profile, s.agentSystemPrompt);
            resultEl.setText(`连接成功：${reply.slice(0, 180)}`);
          } catch (err) {
            resultEl.setText(`失败：${err instanceof Error ? err.message : String(err)}`);
          } finally {
            btn.setDisabled(false);
            btn.setButtonText("测试流式连接");
          }
        })
      )
      .addButton((btn) =>
        btn
          .setButtonText("删除")
          .setWarning()
          .onClick(async () => {
            s.apiProfiles.splice(idx, 1);
            if (s.activeProfileId === profile.id) {
              s.activeProfileId = s.apiProfiles[0]?.id ?? "";
            }
            await this.plugin.saveSettings();
            this.display();
          })
      );
    headSetting.settingEl.addClass("ca-profile-head-setting");

    new Setting(card).setName("预设名称").addText((t) =>
      t.setValue(profile.name).onChange(async (v) => {
        profile.name = v.trim() || `预设 ${idx + 1}`;
        await this.plugin.saveSettings();
      })
    );

    if (profile.mode === "openai-api") {
      new Setting(card).setName("Base URL").addText((t) =>
        t
          .setPlaceholder("https://api.deepseek.com/v1")
          .setValue(profile.baseUrl)
          .onChange(async (v) => {
            profile.baseUrl = v.trim();
            await this.plugin.saveSettings();
          })
      );

      new Setting(card).setName("API Key").addText((t) => {
        t.inputEl.type = "password";
        t.inputEl.autocomplete = "off";
        t.setPlaceholder("Ollama 等本地模型可留空")
          .setValue(profile.apiKey)
          .onChange(async (v) => {
            profile.apiKey = v.trim();
            await this.plugin.saveSettings();
          });
      });

      new Setting(card).setName("模型 ID").addText((t) =>
        t
          .setPlaceholder("deepseek-chat / gemini-2.5-flash / gpt-4o")
          .setValue(profile.model)
          .onChange(async (v) => {
            profile.model = v.trim();
            await this.plugin.saveSettings();
          })
      );

      new Setting(card).setName("发送 PDF 框选截图给视觉模型").addToggle((tg) =>
        tg.setValue(profile.sendImages).onChange(async (v) => {
          profile.sendImages = v;
          await this.plugin.saveSettings();
        })
      );
    } else {
      new Setting(card).setName("CLI 命令").addText((t) =>
        t
          .setPlaceholder("claude / codex")
          .setValue(profile.cliCommand)
          .onChange(async (v) => {
            profile.cliCommand = v.trim();
            await this.plugin.saveSettings();
          })
      );

      new Setting(card).setName("CLI 参数").addText((t) =>
        t
          .setPlaceholder("-p")
          .setValue(profile.cliArgs)
          .onChange(async (v) => {
            profile.cliArgs = v.trim();
            await this.plugin.saveSettings();
          })
      );
    }

    new Setting(card).setName("超时时间（秒）").addText((t) => {
      t.inputEl.type = "number";
      t.setValue(String(profile.timeoutSeconds || 90)).onChange(async (v) => {
        const n = parseInt(v, 10);
        if (Number.isFinite(n) && n >= 10 && n <= 300) {
          profile.timeoutSeconds = n;
          await this.plugin.saveSettings();
        }
      });
    });

    const resultEl = card.createDiv({ cls: "ca-settings-test-result" });
  }
}
