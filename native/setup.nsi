Unicode true
SetCompressor /SOLID lzma
!include MUI2.nsh
!include LogicLib.nsh
!include x64.nsh
!include FileFunc.nsh
Name "OpenType"
OutFile "..\OpenType-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\OpenTypeWord"
RequestExecutionLevel user
BrandingText "OpenType 2.4.2"
VIProductVersion 2.4.2.0
VIAddVersionKey /LANG=1028 ProductName "OpenType"
VIAddVersionKey /LANG=1028 FileDescription "OpenType Word 算式插件 安裝程式"
VIAddVersionKey /LANG=1028 FileVersion "2.4.2"
VIAddVersionKey /LANG=1028 LegalCopyright "czpeanut"
!define ICO "${NSISDIR}\Contrib\Graphics\Icons\modern-install-blue.ico"
!define MUI_ICON "${ICO}"
!define MUI_WELCOMEPAGE_TITLE "安裝 OpenType"
!define MUI_WELCOMEPAGE_TEXT "裝好後，每次打開 Word，上方都會有「OpenType」索引標籤，按一下就能插入算式。$\r$\n$\r$\n不需要系統管理員，也不需要網路。$\r$\n$\r$\n請先存檔並關閉 Word，再按「安裝」。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "安裝完成"
!define MUI_FINISHPAGE_TEXT "打開 Word，點上方的「OpenType」就能開始使用。"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "現在打開 Word"
!define MUI_FINISHPAGE_RUN_FUNCTION OpenWord
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "TradChinese"

!define CON "{5B7A2D0E-6C41-4E0F-9D53-1F2A7C8E9B10}"
!define PAN "{5B7A2D0E-6C41-4E0F-9D53-1F2A7C8E9B11}"
!define ASM "OpenTypeWord, Version=2.4.2.0, Culture=neutral, PublicKeyToken=null"
!define ADDIN "Software\Microsoft\Office\Word\Addins\OpenTypeWord.Connect"
!define UNI "Software\Microsoft\Windows\CurrentVersion\Uninstall\OpenTypeWord"
!define BAK "$LOCALAPPDATA\OpenTypeWord\mathtype-backup"
!define FONTREG "Software\Microsoft\Windows NT\CurrentVersion\Fonts"

Var url
Var moved
Function OpenWord
  ExecShell "open" "winword.exe"
FunctionEnd

!macro WaitWord un
Function ${un}WaitWord
  again:
  FindWindow $0 "OpusApp"
  ${If} $0 <> 0
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Word 還開著。請先存檔並關閉所有 Word 視窗，再按「重試」。" /SD IDCANCEL IDRETRY again
    SetErrorLevel 2
    Quit
  ${EndIf}
FunctionEnd
!macroend
!insertmacro WaitWord ""
!insertmacro WaitWord "un."

!macro Class ID NAME CLS
  WriteRegStr HKCU "Software\Classes\${NAME}" "" "${NAME}"
  WriteRegStr HKCU "Software\Classes\${NAME}\CLSID" "" "${ID}"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}" "" "${NAME}"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\ProgId" "" "${NAME}"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\Implemented Categories\{62C8FE65-4EBB-45E7-B440-6E39B2CDBF29}" "" ""
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\InprocServer32" "" "mscoree.dll"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\InprocServer32" "ThreadingModel" "Both"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\InprocServer32" "Class" "${CLS}"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\InprocServer32" "Assembly" "${ASM}"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\InprocServer32" "RuntimeVersion" "v4.0.30319"
  WriteRegStr HKCU "Software\Classes\CLSID\${ID}\InprocServer32" "CodeBase" "$url"
!macroend
!macro Register
  !insertmacro Class "${CON}" "OpenTypeWord.Connect" "OpenTypeWord.Connect"
  !insertmacro Class "${PAN}" "OpenTypeWord.Pane" "OpenTypeWord.PaneHost"
  WriteRegStr HKCU "${ADDIN}" "FriendlyName" "OpenType"
  WriteRegStr HKCU "${ADDIN}" "Description" "OpenType 算式插件"
  WriteRegDWORD HKCU "${ADDIN}" "LoadBehavior" 3
!macroend
!macro Unregister
  DeleteRegKey HKCU "Software\Classes\CLSID\${CON}"
  DeleteRegKey HKCU "Software\Classes\CLSID\${PAN}"
  DeleteRegKey HKCU "Software\Classes\OpenTypeWord.Connect"
  DeleteRegKey HKCU "Software\Classes\OpenTypeWord.Pane"
  DeleteRegKey HKCU "${ADDIN}"
!macroend

; 把符合的檔案從 $R0 移到備份。移不動（Program Files）就記下來一起請求權限
!macro MoveOld PATTERN
  FindFirst $1 $2 "$R0\${PATTERN}"
  ${DoWhile} $2 != ""
    ClearErrors
    Rename "$R0\$2" "${BAK}\$2"
    ${If} ${Errors}
      StrCpy $R9 '$R9move /y "$R0\$2" "${BAK}\" & '
    ${EndIf}
    FileWriteUTF16LE $R8 "$R0\$2$\r$\n"
    StrCpy $moved 1
    FindNext $1 $2
  ${Loop}
  FindClose $1
!macroend
!macro WordStartup
  ReadRegStr $R1 HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Winword.exe" "Path"
!macroend

Function MathType
  ; 有 MathType 的 Word 工具列時才問
  !insertmacro WordStartup
  ${IfNot} ${FileExists} "$APPDATA\Microsoft\Word\STARTUP\MathType*.dot*"
  ${AndIfNot} ${FileExists} "$R1\STARTUP\MathType*.dot*"
  ${AndIfNot} ${FileExists} "$R1STARTUP\MathType*.dot*"
    Return
  ${EndIf}
  MessageBox MB_YESNO|MB_ICONQUESTION "這台電腦的 Word 裡有 MathType 工具列。$\r$\n$\r$\n如果開 Word 時會跳出 MathType 的錯誤訊息，建議停用。MathType 程式和舊文件裡的算式都不受影響，解除安裝 OpenType 時會自動放回。$\r$\n$\r$\n要停用 MathType 工具列嗎？" /SD IDNO IDYES go
  Return
  go:
  CreateDirectory "${BAK}"
  FileOpen $R8 "${BAK}\list.txt" a
  FileSeek $R8 0 END
  StrCpy $R9 ""
  StrCpy $R0 "$APPDATA\Microsoft\Word\STARTUP"
  !insertmacro MoveOld "MathType*.dot*"
  !insertmacro MoveOld "MathPage.wll"
  StrCpy $R0 "$R1\STARTUP"
  !insertmacro MoveOld "MathType*.dot*"
  !insertmacro MoveOld "MathPage.wll"
  FileClose $R8
  ${If} $R9 != ""
    ExecShellWait "runas" "$SYSDIR\cmd.exe" '/c $R9 exit' SW_HIDE
  ${EndIf}
FunctionEnd

Section
  Call WaitWord
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\img"
  RMDir /r "$INSTDIR\web"
  File /r "pkg\*.*"
  WriteUninstaller "$INSTDIR\uninstall.exe"

  ; DLL 路徑轉成 file:/// 網址（使用者名稱可能有中文或空格）
  System::Call 'shlwapi::UrlCreateFromPathW(w "$INSTDIR\OpenTypeWord.dll", w .r0, *i 2048, i 0) i'
  StrCpy $url $0
  ${If} $url == ""
    StrCpy $url "file:///$INSTDIR\OpenTypeWord.dll"
  ${EndIf}
  !insertmacro Register
  ${If} ${RunningX64}
    SetRegView 64
    !insertmacro Register
    SetRegView 32
  ${EndIf}

  DetailPrint "安裝算式字型"
  CreateDirectory "$LOCALAPPDATA\Microsoft\Windows\Fonts"
  SetOutPath "$LOCALAPPDATA\Microsoft\Windows\Fonts"
  SetOverwrite off
  File "..\fonts\latinmodern-math.otf"
  SetOverwrite on
  WriteRegStr HKCU "${FONTREG}" "Latin Modern Math (OpenType)" "$LOCALAPPDATA\Microsoft\Windows\Fonts\latinmodern-math.otf"
  System::Call 'gdi32::AddFontResourceW(w "$LOCALAPPDATA\Microsoft\Windows\Fonts\latinmodern-math.otf") i'
  SendMessage 0xFFFF 0x001D 0 0 /TIMEOUT=2000
  SetOutPath "$INSTDIR"

  ; 清掉舊版（網頁增益集）的登記，避免出現兩個 OpenType
  DeleteRegValue HKCU "Software\Microsoft\Office\16.0\WEF\Developer" "7c0d1b5e-52b6-4c1e-9f0a-3d8e6a41b27f"
  Delete "$LOCALAPPDATA\OpenTypeWord\manifest.xml"
  Delete "$LOCALAPPDATA\OpenTypeWord\Start-OpenType.docx"

  WriteRegStr HKCU "${UNI}" "DisplayName" "OpenType（Word 算式插件）"
  WriteRegStr HKCU "${UNI}" "DisplayVersion" "2.4.2"
  WriteRegStr HKCU "${UNI}" "Publisher" "czpeanut"
  WriteRegStr HKCU "${UNI}" "URLInfoAbout" "https://github.com/czpeanut/opentype"
  WriteRegStr HKCU "${UNI}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegStr HKCU "${UNI}" "QuietUninstallString" '"$INSTDIR\uninstall.exe" /S'
  WriteRegDWORD HKCU "${UNI}" "NoModify" 1
  WriteRegDWORD HKCU "${UNI}" "NoRepair" 1
  Call MathType
SectionEnd

Section Uninstall
  Call un.WaitWord
  ; 放回 MathType 工具列
  ${If} ${FileExists} "${BAK}\list.txt"
    FileOpen $R8 "${BAK}\list.txt" r
    StrCpy $R9 ""
    ${Do}
      ClearErrors
      FileReadUTF16LE $R8 $1
      ${If} ${Errors}
        ${Break}
      ${EndIf}
      ${If} $1 != ""
        StrCpy $1 $1 -2
        ${GetFileName} $1 $2
        ${If} ${FileExists} "${BAK}\$2"
          ClearErrors
          Rename "${BAK}\$2" "$1"
          ${If} ${Errors}
            StrCpy $R9 '$R9move /y "${BAK}\$2" "$1" & '
          ${EndIf}
        ${EndIf}
      ${EndIf}
    ${Loop}
    FileClose $R8
    ${If} $R9 != ""
      ExecShellWait "runas" "$SYSDIR\cmd.exe" '/c $R9 exit' SW_HIDE
    ${EndIf}
    ${IfNot} ${FileExists} "${BAK}\MathType*.dot*"
      Delete "${BAK}\list.txt"
      RMDir "${BAK}"
    ${EndIf}
  ${EndIf}
  !insertmacro Unregister
  ${If} ${RunningX64}
    SetRegView 64
    !insertmacro Unregister
    SetRegView 32
  ${EndIf}
  DeleteRegKey HKCU "${UNI}"
  RMDir /r "$LOCALAPPDATA\OpenTypeWord\web"
  RMDir /r "$INSTDIR\img"
  RMDir /r "$INSTDIR\web"
  RMDir /r "$INSTDIR\x64"
  RMDir /r "$INSTDIR\x86"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
SectionEnd
