param(
  [int]$Port = 5198,
  [string]$PythonPath = 'python'
)
$ErrorActionPreference = 'Stop'
$projectPath = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
Write-Host "星际小屋浏览器交互预览：http://127.0.0.1:$Port/preview/"
Write-Host '此页面用于查看设计和交互；原生应用请使用 DevEco Studio 运行。'
& $PythonPath -m http.server $Port --bind 127.0.0.1 --directory $projectPath
