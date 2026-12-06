# Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity
<#
.SYNOPSIS
  一键将 obsidian-usebetter 中的插件安装并启用到指定的本地 Obsidian 知识库。
.EXAMPLE
  .\安装插件脚本.ps1 -VaultPath "D:\path\to\your\ObsidianVault"
  .\安装插件脚本.ps1 -VaultPath "D:\path\to\your\ObsidianVault" -Plugins collab-annotations,scholar-library
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$VaultPath,

  [string[]]$Plugins = @("collab-annotations", "scholar-library", "pf-vector-atlas")
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$ObsidianDir = Join-Path $VaultPath ".obsidian"
$PluginsDestRoot = Join-Path $ObsidianDir "plugins"

if (-not (Test-Path $VaultPath)) {
  throw "找不到目标 Obsidian 知识库路径：$VaultPath"
}

New-Item -ItemType Directory -Force -Path $PluginsDestRoot | Out-Null

$CommunityJsonPath = Join-Path $ObsidianDir "community-plugins.json"
$EnabledList = @()
if (Test-Path $CommunityJsonPath) {
  $parsed = Get-Content $CommunityJsonPath -Raw -Encoding utf8 | ConvertFrom-Json
  if ($parsed) { $EnabledList = @($parsed) }
}

foreach ($PluginId in $Plugins) {
  $SrcDir = Join-Path (Join-Path $RepoRoot "plugins") $PluginId
  if (-not (Test-Path $SrcDir)) {
    Write-Warning "跳过未知插件：$PluginId"
    continue
  }
  $DstDir = Join-Path $PluginsDestRoot $PluginId
  New-Item -ItemType Directory -Force -Path $DstDir | Out-Null

  foreach ($CoreFile in @("manifest.json", "main.js", "styles.css")) {
    $SrcFile = Join-Path $SrcDir $CoreFile
    if (Test-Path $SrcFile) {
      Copy-Item $SrcFile (Join-Path $DstDir $CoreFile) -Force
    }
  }

  if ($PluginId -eq "pf-vector-atlas") {
    foreach ($Extra in @("生成向量图谱数据.py", "验证去偏方法学.py", "领域配置模板.json")) {
      $SrcExtra = Join-Path $SrcDir $Extra
      if (Test-Path $SrcExtra) {
        Copy-Item $SrcExtra (Join-Path $DstDir $Extra) -Force
      }
    }
  }

  if ($EnabledList -notcontains $PluginId) {
    $EnabledList += $PluginId
  }
  Write-Host "已安装并启用：$PluginId -> $DstDir"
}

$JsonOut = $EnabledList | ConvertTo-Json -Depth 4
if ($EnabledList.Count -eq 1) {
  $JsonOut = "[`n  `"$($EnabledList[0])`"`n]"
}
Set-Content -Path $CommunityJsonPath -Value $JsonOut -Encoding utf8
Write-Host "全部完成。请在 Obsidian 中执行「重新加载而不保存」或重启生效。"
