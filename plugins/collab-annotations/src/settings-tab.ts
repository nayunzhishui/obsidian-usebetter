// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { testApiProfileConnection } from "./agent-runner";
import type CollabAnnotationsPlugin from "./main";
import { categoryToLabel } from "./parser";
import {
  ALL_CATEGORIES,
  ApiProfile,
  DEFAULT_AGENT_SYSTEM_PROMPT,
  ThreadCategory,
} from "./types";

function makeProfileId(): string {
  return `prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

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

    containerEl.createEl("h2", { text: "协作批注与智能体回复（v2.0）" });

    // --- 1. Collaboration & Display ---
    new Setting(containerEl).setName("协作与交互").setHeading();

    new Setting(containerEl)
      .setName("默认署名（作者昵称）")
      .setDesc("发起新批注或追加回复时使用的署名；不同协作者可在各自 Obsidian 中设置昵称。")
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
      .setDesc("使用内置模型预设自动回复时写入 Callout 的署名。")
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
      .setDesc("创建批注时的默认分类标签，弹窗中随时可切换。")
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
      .setDesc("开启后使用 `> [!comment]-` 默认折叠；关闭则使用 `> [!comment]+` 默认展开。")
      .addToggle((toggle) =>
        toggle.setValue(s.defaultCollapsed).onChange(async (val) => {
          s.defaultCollapsed = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("划词后显示悬浮「批注」按钮")
      .setDesc("在 Markdown 与 PDF 选区上方显示紧凑浮标，避开底部翻译弹窗。")
      .addToggle((toggle) =>
        toggle.setValue(s.showFloatingButton).onChange(async (val) => {
          s.showFloatingButton = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("悬停高亮块显示批注预览气泡")
      .setDesc("鼠标悬停在正文高亮或 PDF 高亮块上时弹出轻量气泡，无需切换侧栏即可速览最新回复。")
      .addToggle((toggle) =>
        toggle.setValue(s.enableHoverPreview).onChange(async (val) => {
          s.enableHoverPreview = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("阅读视图划词启用右键批注菜单")
      .setDesc("在 Markdown 阅读视图选中文字后按鼠标右键，直接选择分类添加原位批注。")
      .addToggle((toggle) =>
        toggle.setValue(s.enableReadingContextMenu).onChange(async (val) => {
          s.enableReadingContextMenu = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("同步在 Markdown 原文插入 ==高亮== 语法")
      .setDesc("默认关闭以保护 LaTeX 公式与双链；开启后会同步在原句添加 ==高亮==。")
      .addToggle((toggle) =>
        toggle.setValue(s.wrapMarkdownHighlight).onChange(async (val) => {
          s.wrapMarkdownHighlight = val;
          await this.plugin.saveSettings();
        })
      );

    // --- 2. Multi-Model Shared API Profiles ---
    new Setting(containerEl)
      .setName("多模型 API 预设中心（与文献插件自动共享）")
      .setDesc(
        "自由添加任意数量的 OpenAI 兼容 API（DeepSeek / OpenAI / Gemini / Claude / Ollama 等）或本地 CLI 命令。保存后，「全能文献管理与阅读（scholar-library）」插件会自动复用这里的模型预设，无需重复配置 Key。"
      )
      .setHeading();

    new Setting(containerEl)
      .setName("在磁盘中记住 API Key")
      .setDesc("开启后保存于插件 data.json（请勿将 data.json 推送至公开仓库）；关闭则仅本次会话有效。")
      .addToggle((toggle) =>
        toggle.setValue(s.rememberApiKey).onChange(async (val) => {
          s.rememberApiKey = val;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("新增模型预设")
      .addButton((btn) =>
        btn
          .setButtonText("+ 添加 OpenAI 兼容 API")
          .setCta()
          .onClick(async () => {
            const p: ApiProfile = {
              id: makeProfileId(),
              name: `API 模型 ${s.apiProfiles.length + 1}`,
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
          })
      )
      .addButton((btn) =>
        btn.setButtonText("+ 添加本地 CLI").onClick(async () => {
          const p: ApiProfile = {
            id: makeProfileId(),
            name: `本地 CLI ${s.apiProfiles.length + 1}`,
            mode: "local-cli",
            baseUrl: "",
            apiKey: "",
            model: "",
            sendImages: false,
            cliCommand: "claude",
            cliArgs: "-p",
            timeoutSeconds: 120,
          };
          s.apiProfiles.push(p);
          if (!s.activeProfileId) s.activeProfileId = p.id;
          await this.plugin.saveSettings();
          this.display();
        })
      );

    if (s.apiProfiles.length === 0) {
      containerEl.createDiv({
        cls: "ca-settings-empty-profiles",
        text: "当前未配置内置模型预设（默认仅使用外部 Agent 协议）。点击上方按钮即可自由添加 API 或本地 CLI。",
      });
    } else {
      for (let i = 0; i < s.apiProfiles.length; i++) {
        this.renderProfileCard(containerEl, s.apiProfiles[i], i);
      }
    }

    new Setting(containerEl)
      .setName("上下文提取行数半径")
      .setDesc("Markdown 批注向内置 Agent 发送批注前后各多少行原文作为上下文（默认 25 行）。")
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
      .setDesc("控制批注回复风格与 Obsidian 公式格式规范。")
      .addTextArea((ta) => {
        ta.inputEl.rows = 5;
        ta.inputEl.addClass("ca-settings-textarea");
        ta.setValue(s.agentSystemPrompt).onChange(async (val) => {
          s.agentSystemPrompt = val.trim() || DEFAULT_AGENT_SYSTEM_PROMPT;
          await this.plugin.saveSettings();
        });
      });

    // --- 3. PDF Companion & Region Crop ---
    new Setting(containerEl).setName("PDF 伴随笔记与框选截图").setHeading();

    new Setting(containerEl)
      .setName("PDF 伴随批注文件后缀")
      .setDesc("默认“ 批注”，例如 `线性代数 斯特朗.pdf` 自动对应 `线性代数 斯特朗 批注.md`（禁止下划线）。")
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

    // --- 4. External Agent Channel & Export ---
    new Setting(containerEl).setName("外部 Agent 待办索引与导出").setHeading();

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
      .setDesc("为新建的 PDF 伴随笔记、待办索引与导出报告自动写入完整 YAML Frontmatter。")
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
      .setName(`${isDefault ? "★ " : ""}${profile.name}（${profile.mode === "openai-api" ? "HTTP API" : "本地 CLI"}）`)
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
        btn.setButtonText("测试").onClick(async () => {
          btn.setDisabled(true);
          btn.setButtonText("测试中…");
          resultEl.setText("正在测试模型连接…");
          try {
            const reply = await testApiProfileConnection(this.app, profile, s.agentSystemPrompt);
            resultEl.setText(`连接成功：${reply.slice(0, 200)}`);
          } catch (err) {
            resultEl.setText(`失败：${err instanceof Error ? err.message : String(err)}`);
          } finally {
            btn.setDisabled(false);
            btn.setButtonText("测试");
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
          .setPlaceholder("https://api.openai.com/v1")
          .setValue(profile.baseUrl)
          .onChange(async (v) => {
            profile.baseUrl = v.trim();
            await this.plugin.saveSettings();
          })
      );

      new Setting(card).setName("API Key").addText((t) => {
        t.inputEl.type = "password";
        t.inputEl.autocomplete = "off";
        t.setPlaceholder("本地模型可留空")
          .setValue(profile.apiKey)
          .onChange(async (v) => {
            profile.apiKey = v.trim();
            await this.plugin.saveSettings();
          });
      });

      new Setting(card).setName("模型 ID").addText((t) =>
        t
          .setPlaceholder("gpt-4o / deepseek-chat / gemini-2.5-pro")
          .setValue(profile.model)
          .onChange(async (v) => {
            profile.model = v.trim();
            await this.plugin.saveSettings();
          })
      );

      new Setting(card)
        .setName("发送 PDF 截图给视觉模型")
        .addToggle((tg) =>
          tg.setValue(profile.sendImages).onChange(async (v) => {
            profile.sendImages = v;
            await this.plugin.saveSettings();
          })
        );
    } else {
      new Setting(card).setName("CLI 命令").addText((t) =>
        t
          .setPlaceholder("claude / codex / python")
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
