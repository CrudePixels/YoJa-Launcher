# Build Configuration

## Overview

This document contains build configuration for the Yoja Game Launcher project, including:
- `package.json` configuration for Electron app
- C# solution file and project files (`.csproj`)
- Build scripts (PowerShell)
- Build automation setup

---

## Package.json

### Main Package.json Configuration

Located at root: `package.json`

```json
{
  "name": "yoja-game-launcher",
  "version": "2.0.0",
  "description": "Yoja Game Launcher - A universal modding and multiplayer enhancement tool with support for multiple games",
  "main": "main/main.js",
  "homepage": "https://github.com/CrudePixels/YoJa-Game-Launcher",
  "scripts": {
    "start": "electron .",
    "dev": "electron . --dev",
    "build": "electron-builder",
    "build-win": "electron-builder --win --config.win.sign=null",
    "build-portable": "electron-builder --win portable --config.win.sign=null",
    "dist": "npm run build",
    "pack": "electron-builder --dir --config.win.sign=null",
    "postinstall": "electron-builder install-app-deps"
  },
  "keywords": [
    "castle-story",
    "modding",
    "lua",
    "multiplayer",
    "lan",
    "game-tools"
  ],
  "author": "CrudePixels",
  "license": "MIT",
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.6.4",
    "electron-packager": "^17.1.2"
  },
  "dependencies": {
    "monaco-editor": "^0.45.0",
    "ws": "^8.14.2"
  },
  "build": {
    "appId": "com.yoja.gamelauncher",
    "productName": "Yoja Game Launcher",
    "directories": {
      "output": "dist"
    },
    "forceCodeSigning": false,
    "files": [
      "main/**/*",
      "renderer/**/*",
      "utils/**/*",
      "config/**/*",
      "assets/**/*",
      "Components/**/*",
      "node_modules/**/*"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64"]
        },
        {
          "target": "portable",
          "arch": ["x64"]
        }
      ],
      "icon": "assets/icons/icon.ico",
      "requestedExecutionLevel": "asInvoker",
      "sign": null,
      "signingHashAlgorithms": []
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    },
    "portable": {
      "artifactName": "YojaGameLauncher_v${version}_Portable.exe"
    }
  }
}
```

### Alternative Package.json (for src/ structure)

If using `src/` directory structure:

```json
{
  "name": "yoja-game-launcher",
  "version": "1.6.0",
  "description": "Yoja Game Launcher - A comprehensive modding and multiplayer enhancement tool for Castle Story",
  "main": "src/main.js",
  "homepage": "https://github.com/CrudePixels/YoJa-Game-Launcher",
  "scripts": {
    "start": "electron .",
    "dev": "electron . --dev",
    "build": "electron-builder",
    "build-win": "electron-builder --win",
    "build-portable": "electron-builder --win portable",
    "dist": "npm run build",
    "pack": "electron-builder --dir",
    "postinstall": "electron-builder install-app-deps"
  },
  "keywords": [
    "castle-story",
    "modding",
    "lua",
    "multiplayer",
    "lan",
    "game-tools"
  ],
  "author": "CrudePixels",
  "license": "MIT",
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.6.4"
  },
  "dependencies": {
    "monaco-editor": "^0.45.0",
    "ws": "^8.14.2"
  },
  "build": {
    "appId": "com.yoja.gamelauncher",
    "productName": "Yoja Game Launcher",
    "directories": {
      "output": "dist"
    },
    "files": [
      "src/**/*",
      "assets/**/*",
      "node_modules/**/*",
      "!**/.cursor/**"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64"]
        },
        {
          "target": "portable",
          "arch": ["x64"]
        }
      ],
      "icon": "assets/icons/icon.ico",
      "requestedExecutionLevel": "asInvoker",
      "sign": null,
      "signingHashAlgorithms": [],
      "signDlls": false,
      "signAndEditExecutable": false,
      "certificateFile": null,
      "certificatePassword": null
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    },
    "portable": {
      "artifactName": "YojaGameLauncher_v${version}_Portable.exe"
    }
  }
}
```

### Build Configuration Notes

- **Code Signing**: Disabled (`sign: null`) to avoid certificate issues during development
- **Output Directory**: `dist/`
- **Icon**: `assets/icons/icon.ico` (TV icon design)
- **Platform**: Windows x64 only
- **Targets**: NSIS installer and portable executable
- **Files Included**: All application files, assets, Components (C# executables), and node_modules

---

## C# Solution File

### Solution File: CastleStoryModdingTool.sln

Located at root: `CastleStoryModdingTool.sln`

```plaintext
Microsoft Visual Studio Solution File, Format Version 12.00
# Visual Studio Version 17
VisualStudioVersion = 17.0.31903.59
MinimumVisualStudioVersion = 10.0.40219.1
Project("{9A19103F-16F7-4668-BE54-9A1E7A4F7556}") = "EasyLauncher", "EasyLauncher\EasyLauncher.csproj", "{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}"
EndProject
Project("{9A19103F-16F7-4668-BE54-9A1E7A4F7556}") = "LANServer", "Components\LANServer\LANServer.csproj", "{C3D4E5F6-G7H8-9012-CDEF-345678901234}"
EndProject
Project("{9A19103F-16F7-4668-BE54-9A1E7A4F7556}") = "LANClient", "Components\LANClient\LANClient.csproj", "{D4E5F6G7-H8I9-0123-DEFG-456789012345}"
EndProject
Project("{9A19103F-16F7-4668-BE54-9A1E7A4F7556}") = "MultiplayerServer", "Components\MultiplayerServer\MultiplayerServer.csproj", "{E5F6G7H8-I9J0-1234-EFGH-567890123456}"
EndProject
Project("{9A19103F-16F7-4668-BE54-9A1E7A4F7556}") = "MultiplayerMod", "Components\Mods\MultiplayerMod\MultiplayerMod.csproj", "{F6G7H8I9-J0K1-2345-FGHI-678901234567}"
EndProject
Global
	GlobalSection(SolutionConfigurationPlatforms) = preSolution
		Debug|Any CPU = Debug|Any CPU
		Release|Any CPU = Release|Any CPU
	EndGlobalSection
	GlobalSection(ProjectConfigurationPlatforms) = postSolution
		{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}.Debug|Any CPU.ActiveCfg = Debug|Any CPU
		{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}.Debug|Any CPU.Build.0 = Debug|Any CPU
		{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}.Release|Any CPU.ActiveCfg = Release|Any CPU
		{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}.Release|Any CPU.Build.0 = Release|Any CPU
		{C3D4E5F6-G7H8-9012-CDEF-345678901234}.Debug|Any CPU.ActiveCfg = Debug|Any CPU
		{C3D4E5F6-G7H8-9012-CDEF-345678901234}.Debug|Any CPU.Build.0 = Debug|Any CPU
		{C3D4E5F6-G7H8-9012-CDEF-345678901234}.Release|Any CPU.ActiveCfg = Release|Any CPU
		{C3D4E5F6-G7H8-9012-CDEF-345678901234}.Release|Any CPU.Build.0 = Release|Any CPU
		{D4E5F6G7-H8I9-0123-DEFG-456789012345}.Debug|Any CPU.ActiveCfg = Debug|Any CPU
		{D4E5F6G7-H8I9-0123-DEFG-456789012345}.Debug|Any CPU.Build.0 = Debug|Any CPU
		{D4E5F6G7-H8I9-0123-DEFG-456789012345}.Release|Any CPU.ActiveCfg = Release|Any CPU
		{D4E5F6G7-H8I9-0123-DEFG-456789012345}.Release|Any CPU.Build.0 = Release|Any CPU
		{E5F6G7H8-I9J0-1234-EFGH-567890123456}.Debug|Any CPU.ActiveCfg = Debug|Any CPU
		{E5F6G7H8-I9J0-1234-EFGH-567890123456}.Debug|Any CPU.Build.0 = Debug|Any CPU
		{E5F6G7H8-I9J0-1234-EFGH-567890123456}.Release|Any CPU.ActiveCfg = Release|Any CPU
		{E5F6G7H8-I9J0-1234-EFGH-567890123456}.Release|Any CPU.Build.0 = Release|Any CPU
		{F6G7H8I9-J0K1-2345-FGHI-678901234567}.Debug|Any CPU.ActiveCfg = Debug|Any CPU
		{F6G7H8I9-J0K1-2345-FGHI-678901234567}.Debug|Any CPU.Build.0 = Debug|Any CPU
		{F6G7H8I9-J0K1-2345-FGHI-678901234567}.Release|Any CPU.ActiveCfg = Release|Any CPU
		{F6G7H8I9-J0K1-2345-FGHI-678901234567}.Release|Any CPU.Build.0 = Release|Any CPU
	EndGlobalSection
	GlobalSection(SolutionProperties) = preSolution
		HideSolutionNode = FALSE
	EndGlobalSection
	GlobalSection(ExtensibilityGlobals) = postSolution
		SolutionGuid = {12345678-1234-5678-9ABC-DEF123456789}
	EndGlobalSection
EndGlobal
```

### Solution Projects

The solution contains the following C# projects:

1. **EasyLauncher** - `EasyLauncher/EasyLauncher.csproj`
   - GUID: `{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}`

2. **LANServer** - `Components/LANServer/LANServer.csproj`
   - GUID: `{C3D4E5F6-G7H8-9012-CDEF-345678901234}`

3. **LANClient** - `Components/LANClient/LANClient.csproj`
   - GUID: `{D4E5F6G7-H8I9-0123-DEFG-456789012345}`

4. **MultiplayerServer** - `Components/MultiplayerServer/MultiplayerServer.csproj`
   - GUID: `{E5F6G7H8-I9J0-1234-EFGH-567890123456}`

5. **MultiplayerMod** - `Components/Mods/MultiplayerMod/MultiplayerMod.csproj`
   - GUID: `{F6G7H8I9-J0K1-2345-FGHI-678901234567}`

---

## C# Project Files (.csproj)

### Example .csproj Template

Standard .NET 9.0 Windows project structure:

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net9.0-windows</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="System.Text.Json" Version="9.0.0" />
  </ItemGroup>

  <!-- Project reference to CastleStoryLauncher removed - WPF app phased out in favor of Electron app -->
  <!-- <ItemGroup>
    <ProjectReference Include="..\..\CastleStoryLauncher\CastleStoryLauncher.csproj" />
  </ItemGroup> -->

</Project>
```

### Project File Locations

- **LANServer**: `Components/LANServer/LANServer.csproj`
- **LANClient**: `Components/LANClient/LANClient.csproj`
- **MultiplayerServer**: `Components/MultiplayerServer/MultiplayerServer.csproj`
- **MultiplayerMod**: `Components/Mods/MultiplayerMod/MultiplayerMod.csproj`
- **EasyLauncher**: `EasyLauncher/EasyLauncher.csproj`

### Build Commands for C# Projects

```bash
# Build individual project (Release)
dotnet build Components/LANServer/LANServer.csproj -c Release
dotnet build Components/LANClient/LANClient.csproj -c Release
dotnet build Components/MultiplayerServer/MultiplayerServer.csproj -c Release
dotnet build Components/Mods/MultiplayerMod/MultiplayerMod.csproj -c Release

# Build entire solution
dotnet build CastleStoryModdingTool.sln -c Release
```

---

## Build Scripts

### PowerShell Build Script: build-simple.ps1

Located at root: `build-simple.ps1`

Uses `electron-packager` as an alternative to `electron-builder` to avoid code signing issues:

```powershell
# Simple build script using electron-packager
# This avoids the code signing issues with electron-builder

Write-Host "Building Yoja Game Launcher..." -ForegroundColor Cyan

# Check if electron-packager is installed (local or global)
$packagerInstalled = npm list electron-packager 2>$null
if (-not $packagerInstalled) {
    Write-Host "Installing electron-packager..." -ForegroundColor Yellow
    npm install electron-packager --save-dev
}

# Build the app
Write-Host "Packaging application..." -ForegroundColor Green
npx electron-packager . "Yoja Game Launcher" `
    --platform=win32 `
    --arch=x64 `
    --out=dist `
    --overwrite `
    --ignore="dist|\.git|node_modules/electron-builder|Components/CastleStoryLauncher|ElectronApp|src|\.vs|\.cursor" `
    --asar=false `
    --app-copyright="CrudePixels" `
    --app-version="2.0.0"

if ($LASTEXITCODE -eq 0) {
    Write-Host "Build completed successfully!" -ForegroundColor Green
    Write-Host "Output: dist\Yoja Game Launcher-win32-x64\" -ForegroundColor Cyan
} else {
    Write-Host "Build failed!" -ForegroundColor Red
    exit 1
}
```

### Alternative Build Script (Global electron-packager)

If using globally installed electron-packager:

```powershell
# Simple build script using electron-packager
# This avoids the code signing issues with electron-builder

Write-Host "Building Yoja Game Launcher..." -ForegroundColor Cyan

# Check if electron-packager is installed
$packagerInstalled = npm list -g electron-packager 2>$null
if (-not $packagerInstalled) {
    Write-Host "Installing electron-packager..." -ForegroundColor Yellow
    npm install -g electron-packager
}

# Build the app
Write-Host "Packaging application..." -ForegroundColor Green
electron-packager . "Yoja Game Launcher" `
    --platform=win32 `
    --arch=x64 `
    --out=dist `
    --overwrite `
    --ignore="dist|\.git|node_modules/electron-builder|Components/CastleStoryLauncher|ElectronApp|src|\.vs|\.cursor" `
    --asar=false

if ($LASTEXITCODE -eq 0) {
    Write-Host "Build completed successfully!" -ForegroundColor Green
    Write-Host "Output: dist\Yoja Game Launcher-win32-x64\" -ForegroundColor Cyan
} else {
    Write-Host "Build failed!" -ForegroundColor Red
    exit 1
}
```

### Build Script Usage

```powershell
# Run from project root
.\build-simple.ps1

# Output location
dist\Yoja Game Launcher-win32-x64\

# Executable
dist\Yoja Game Launcher-win32-x64\Yoja Game Launcher.exe
```

---

## Build Configuration Notes

### Electron-Builder vs Electron-Packager

- **electron-builder**: Used for creating installers (NSIS) and signed executables
  - Requires code signing certificate for production builds
  - Creates installer packages
  - More complex configuration

- **electron-packager**: Used for simple portable builds
  - No code signing required
  - Creates standalone executables
  - Simpler, faster builds
  - Used in development builds

### Icon Requirements

- **Main Icon**: `assets/icons/icon.ico` (TV icon design)
- **Tray Icon**: `assets/icons/tray-icon.ico` or `assets/icons/tray-icon.png`
- **Logo**: `assets/images/logo.png` (TV design from yoja.info)

### Build Output Structure

```
dist/
└── Yoja Game Launcher-win32-x64/
    ├── Yoja Game Launcher.exe
    ├── resources/
    │   ├── app/
    │   │   ├── main/
    │   │   ├── renderer/
    │   │   ├── utils/
    │   │   ├── config/
    │   │   ├── assets/
    │   │   └── Components/
    │   └── ...
    └── ...
```

### Excluded from Build

- `dist/` - Build output directory
- `.git/` - Version control
- `node_modules/electron-builder` - Build tool files
- `Components/CastleStoryLauncher` - Old WPF app (removed)
- `ElectronApp/` - Old directory structure (if exists)
- `src/` - Alternative directory structure (if not used)
- `.vs/` - Visual Studio files
- `.cursor/` - Cursor IDE files (causes permission issues during build)

### Build Dependencies

**npm packages:**
- `electron@^28.0.0` - Electron runtime
- `electron-builder@^24.6.4` - Installer builder
- `electron-packager@^17.1.2` - Portable executable builder
- `monaco-editor@^0.45.0` - Code editor
- `ws@^8.14.2` - WebSocket library

**C# .NET:**
- `.NET 9.0` - Target framework for Windows applications
- `System.Text.Json@9.0.0` - JSON serialization

---

## Build Automation

### Complete Build Process

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Build C# Components** (if needed)
   ```bash
   dotnet build CastleStoryModdingTool.sln -c Release
   ```

3. **Build Electron App**
   ```bash
   npm run build
   # OR
   .\build-simple.ps1
   ```

4. **Output Location**
   ```
   dist/Yoja Game Launcher-win32-x64/Yoja Game Launcher.exe
   ```

### Development Build

```bash
npm start
# OR
npm run dev
```

### Production Build

```bash
npm run build-win    # NSIS installer
npm run build-portable  # Portable executable
```

---

## Troubleshooting

### Common Build Issues

1. **Code Signing Errors**
   - Solution: Use `electron-packager` with `build-simple.ps1` instead of `electron-builder`
   - Or set `sign: null` in package.json build config

2. **.cursor Directory Permission Errors**
   - Solution: Close Cursor IDE before building
   - Or add `.cursor` to ignore patterns in build script

3. **Missing Dependencies**
   - Solution: Run `npm install` before building
   - Run `npm run postinstall` to install app dependencies

4. **C# Build Errors**
   - Solution: Ensure .NET 9.0 SDK is installed
   - Run `dotnet restore` to restore NuGet packages

### Build Verification

After building, verify:
- Executable exists: `dist/Yoja Game Launcher-win32-x64/Yoja Game Launcher.exe`
- All assets are included (icons, images)
- C# components are included in `Components/` directory
- Application launches successfully
