// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { parseCustomJournalRanks } from "./journal-ranks";
import type ScholarLibraryPlugin from "./main";
import { SimpleTextPromptModal } from "./modals";
import { CitationStyle, ScholarApiProfile } from "./types";

function makeLocalProfileId(): string {
  return `sl-prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}

export class ScholarLibrarySettingTab extends PluginSettingTab {
  private readonly plugin: ScholarLibraryPlugin;

  constructor(app: App, plugin: ScholarLibraryPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("sl-settings");

    const s = this.plugin.settings;
    containerEl.createEl("h2", { text: "全能文献管理与沉浸阅读（scholar-library v1.0）" });

    // --- 1. Library & Notes ---
    new Setting(containerEl).setName("文献库与精读笔记").setHeading();

    new Setting(containerEl)
      .setName("精读笔记卡存放目录")
      .setDesc("点击「生成精读卡」时创建的 Markdown 文献笔记目录（禁止下划线）。")
      .addText((t) =>
        t
          .setPlaceholder("文献精读库")
          .setValue(s.notesFolder)
          .onChange(async (v) => {
            s.notesFolder = (v.trim() || "文献精读库").replace(/_/g, "-");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("自定义精读卡模板路径（可选）")
      .setDesc("留空使用内置通用学术模板；若填写库内模板路径（如 `模板与规范/模板 论文精读证据卡.md`），将直接套用该模板。")
      .addText((t) =>
        t
          .setPlaceholder("模板与规范/模板 论文精读证据卡.md")
          .setValue(s.noteTemplatePath)
          .onChange(async (v) => {
            s.noteTemplatePath = v.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("入库时自动创建精读 Markdown 笔记")
      .setDesc("默认关闭（推荐：按需点击「生成精读卡」或打批注时自动建卡，避免批量导入 Zotero 时堆满空文件）。")
      .addToggle((tg) =>
        tg.setValue(s.autoCreateNoteOnImport).onChange(async (v) => {
          s.autoCreateNoteOnImport = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("PDF 自动重命名归档")
      .setDesc("开启后扫描/入库本地 PDF 时按「年份-第一作者-简题.pdf」（零下划线）自动归档到下方目录。")
      .addToggle((tg) =>
        tg.setValue(s.autoRenamePdf).onChange(async (v) => {
          s.autoRenamePdf = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("PDF 自动归档目录")
      .addText((t) =>
        t
          .setPlaceholder("文献精读库/PDF原文")
          .setValue(s.pdfArchiveFolder)
          .onChange(async (v) => {
            s.pdfArchiveFolder = (v.trim() || "文献精读库/PDF原文").replace(/_/g, "-");
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("生成笔记附带知识库 YAML 契约头")
      .setDesc("确保新建文献笔记满足完整 YAML Frontmatter 与 Antigravity 署名规范。")
      .addToggle((tg) =>
        tg.setValue(s.useVaultContractFrontmatter).onChange(async (v) => {
          s.useVaultContractFrontmatter = v;
          await this.plugin.saveSettings();
        })
      );

    // --- 2. Journal Ranking (3-tier) ---
    new Setting(containerEl).setName("三层期刊分区与影响因子引擎").setHeading();

    new Setting(containerEl)
      .setName("EasyScholar SecretKey（可选，查全量中科院/JCR/CSSCI/北大核心/CCF）")
      .setDesc("与 Zotero 绿青蛙同源；留空时仍自动使用内置高频离线分区表 + OpenAlex 免费指标兜底。")
      .addText((t) => {
        t.inputEl.type = "password";
        t.inputEl.autocomplete = "off";
        t.setPlaceholder("可选填写 EasyScholar SecretKey")
          .setValue(s.easyScholarSecretKey)
          .onChange(async (v) => {
            s.easyScholarSecretKey = v.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("启用 OpenAlex 免费公开期刊指标兜底")
      .setDesc("离线表未命中且未配置 EasyScholar 时，免费查询 2 年平均被引与 H-index。")
      .addToggle((tg) =>
        tg.setValue(s.enableOpenAlexFallback).onChange(async (v) => {
          s.enableOpenAlexFallback = v;
          await this.plugin.saveSettings();
        })
      );

    const customCount = Object.keys(this.plugin.store.getDatabase().customJournalRanks).length;
    new Setting(containerEl)
      .setName(`导入自定义本地期刊分区表（当前已导入 ${customCount} 条）`)
      .setDesc("支持粘贴 JSON 或 CSV（表头如：journal,casMajor,casTop,jcr,impactFactor,cssci,pkuCore,cscd,ccf），离线秒级命中。")
      .addButton((btn) =>
        btn.setButtonText("粘贴导入 CSV / JSON").onClick(() => {
          new SimpleTextPromptModal(
            this.app,
            "导入自定义期刊分区表（CSV 或 JSON）",
            "journal,casMajor,casTop,jcr,impactFactor,cssci,pkuCore,cscd,ccf\nPsychological Bulletin,中科院1区,true,Q1,17.3,false,false,false,",
            (raw) => {
              try {
                const parsed = parseCustomJournalRanks(raw);
                const cnt = this.plugin.store.importCustomRanks(parsed);
                new Notice(`成功导入 ${cnt} 条自定义期刊分区映射并已应用至现有文献。`);
                this.display();
              } catch (err) {
                new Notice(`导入解析失败：${err instanceof Error ? err.message : String(err)}`);
              }
            },
            true
          ).open();
        })
      );

    // --- 3. Zotero Sync & Citations ---
    new Setting(containerEl).setName("Zotero 同步与引文格式").setHeading();

    new Setting(containerEl)
      .setName("Zotero 7 Local API 地址")
      .setDesc("默认 http://127.0.0.1:23119，需在 Zotero 7 设置 → 高级 中开启本地通信。")
      .addText((t) =>
        t
          .setPlaceholder("http://127.0.0.1:23119")
          .setValue(s.zoteroLocalApiUrl)
          .onChange(async (v) => {
            s.zoteroLocalApiUrl = v.trim() || "http://127.0.0.1:23119";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("默认参考文献格式")
      .addDropdown((dd) =>
        dd
          .addOption("apa7", "APA 7th")
          .addOption("gbt7714", "GB/T 7714-2015（国标）")
          .addOption("ieee", "IEEE")
          .addOption("bibtex", "BibTeX")
          .setValue(s.defaultCitationStyle)
          .onChange(async (v) => {
            s.defaultCitationStyle = v as CitationStyle;
            await this.plugin.saveSettings();
          })
      );

    // --- 4. Translation & Glossary ---
    new Setting(containerEl).setName("学术翻译、双语伴读与术语词表").setHeading();

    new Setting(containerEl)
      .setName("划词翻译触发方式")
      .setDesc("按钮模式会在选区下方展示紧凑「译」字浮标，与上方「批注」按钮错开无重叠。")
      .addDropdown((dd) =>
        dd
          .addOption("button", "点击「译」浮标后翻译（推荐）")
          .addOption("auto", "选中后自动弹窗翻译")
          .addOption("manual", "仅使用命令 / 伴读面板翻译")
          .setValue(s.translationTrigger)
          .onChange(async (v) => {
            s.translationTrigger = v as "button" | "auto" | "manual";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("目标翻译语言")
      .addText((t) =>
        t
          .setPlaceholder("简体中文")
          .setValue(s.targetLanguage)
          .onChange(async (v) => {
            s.targetLanguage = v.trim() || "简体中文";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("专业学术术语词表（每行：英文术语 = 固定中文译法）")
      .setDesc("翻译划词与整页双语对照时自动注入提示词，保证全篇术语一致。")
      .addTextArea((ta) => {
        ta.inputEl.rows = 6;
        ta.inputEl.addClass("sl-settings-textarea");
        ta.setValue(s.glossary.map((g) => `${g.source} = ${g.target}`).join("\n")).onChange(
          async (val) => {
            s.glossary = val
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const idx = line.indexOf("=");
                if (idx < 0) return { source: line, target: line };
                return { source: line.slice(0, idx).trim(), target: line.slice(idx + 1).trim() };
              })
              .filter((g) => g.source && g.target);
            await this.plugin.saveSettings();
          }
        );
      });

    // --- 5. Shared & Local API Profiles ---
    new Setting(containerEl).setName("模型 API 配置（自动共享协作批注预设）").setHeading();

    const collabApi = this.plugin.bridge.getCollabApi();
    const sharedCount = collabApi?.getApiProfiles().length ?? 0;

    new Setting(containerEl)
      .setName("优先共享「协作批注与智能体回复」插件中的模型预设")
      .setDesc(
        collabApi
          ? `已检测到协作批注插件（当前共享 ${sharedCount} 个模型预设），无需在此重复填写 API Key。`
          : "未检测到启用的协作批注插件，可在下方单独添加本插件的模型预设。"
      )
      .addToggle((tg) =>
        tg.setValue(s.useSharedCollabApi).onChange(async (v) => {
          s.useSharedCollabApi = v;
          await this.plugin.saveSettings();
          this.display();
        })
      )
      .addButton((btn) =>
        btn
          .setButtonText("打开协作批注 API 设置")
          .setDisabled(!collabApi)
          .onClick(() => collabApi?.openSettingsTab())
      );

    new Setting(containerEl)
      .setName("独立模型预设（不依赖批注插件时使用）")
      .addButton((btn) =>
        btn.setButtonText("+ 添加 OpenAI 兼容 API").onClick(async () => {
          const p: ScholarApiProfile = {
            id: makeLocalProfileId(),
            name: `文献模型 ${s.localApiProfiles.length + 1}`,
            mode: "openai-api",
            baseUrl: "https://api.openai.com/v1",
            apiKey: "",
            model: "",
            sendImages: false,
            cliCommand: "",
            cliArgs: "",
            timeoutSeconds: 90,
          };
          s.localApiProfiles.push(p);
          if (!s.activeLocalProfileId) s.activeLocalProfileId = p.id;
          await this.plugin.saveSettings();
          this.display();
        })
      );

    if (s.localApiProfiles.length > 0) {
      new Setting(containerEl)
        .setName("在磁盘中记住独立预设的 API Key")
        .addToggle((tg) =>
          tg.setValue(s.rememberApiKey).onChange(async (v) => {
            s.rememberApiKey = v;
            await this.plugin.saveSettings();
          })
        );

      s.localApiProfiles.forEach((prof, idx) => {
        const box = containerEl.createDiv({ cls: "sl-settings-profile-card" });
        new Setting(box)
          .setName(`独立预设：${prof.name}`)
          .addButton((b) =>
            b
              .setButtonText("删除")
              .setWarning()
              .onClick(async () => {
                s.localApiProfiles.splice(idx, 1);
                await this.plugin.saveSettings();
                this.display();
              })
          );
        new Setting(box).setName("名称").addText((t) =>
          t.setValue(prof.name).onChange(async (v) => {
            prof.name = v.trim() || `预设 ${idx + 1}`;
            await this.plugin.saveSettings();
          })
        );
        new Setting(box).setName("Base URL").addText((t) =>
          t.setValue(prof.baseUrl).onChange(async (v) => {
            prof.baseUrl = v.trim();
            await this.plugin.saveSettings();
          })
        );
        new Setting(box).setName("API Key").addText((t) => {
          t.inputEl.type = "password";
          t.setValue(prof.apiKey).onChange(async (v) => {
            prof.apiKey = v.trim();
            await this.plugin.saveSettings();
          });
        });
        new Setting(box).setName("Model ID").addText((t) =>
          t.setValue(prof.model).onChange(async (v) => {
            prof.model = v.trim();
            await this.plugin.saveSettings();
          })
        );
      });
    }
  }
}
