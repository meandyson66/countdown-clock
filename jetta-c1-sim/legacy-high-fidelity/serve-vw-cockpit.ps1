# 本地静态服务（无需 Node）— 用于 Three.js + GLB
param([switch]$NoBrowser)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$port = 8878
$url = "http://127.0.0.1:$port/"

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".htm"  = "text/html; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".mjs"  = "text/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".glb"  = "model/gltf-binary"
  ".gltf" = "model/gltf+json"
  ".webp" = "image/webp"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".ico"  = "image/x-icon"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
try {
  $listener.Start()
} catch {
  Write-Host "无法监听 $url（可能端口被占用或需管理员）。错误: $_" -ForegroundColor Red
  exit 1
}

Write-Host "VW 驾驶舱 Three.js: ${url}vw-cockpit-three.html"
Write-Host "按 Ctrl+C 停止服务"
if (-not $NoBrowser) {
  Start-Process "${url}vw-cockpit-three.html?v=10"
}

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $path = $ctx.Request.Url.LocalPath
  if ($path -eq "/") { $path = "/vw-cockpit-three.html" }
  $rel = $path.TrimStart("/").Replace("/", [IO.Path]::DirectorySeparatorChar)
  $file = [IO.Path]::GetFullPath((Join-Path $root $rel))

  try {
    if (-not $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
      $ctx.Response.StatusCode = 403
    }
    elseif (Test-Path $file -PathType Leaf) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $type = $mime[$ext]
      if (-not $type) { $type = "application/octet-stream" }
      $ctx.Response.StatusCode = 200
      $ctx.Response.ContentType = $type
      $ctx.Response.Headers.Add("Cache-Control", "no-cache")
      $ctx.Response.ContentLength64 = $bytes.Length
      if ($ctx.Request.HttpMethod -ne "HEAD") {
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    }
    else {
      $ctx.Response.StatusCode = 404
      $msg = [Text.Encoding]::UTF8.GetBytes("404 Not Found: $path")
      $ctx.Response.ContentType = "text/plain; charset=utf-8"
      $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
    }
  }
  catch {
    $ctx.Response.StatusCode = 500
  }
  finally {
    $ctx.Response.Close()
  }
}