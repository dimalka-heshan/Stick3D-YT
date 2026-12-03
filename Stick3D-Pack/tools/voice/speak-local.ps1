param(
  [Parameter(Mandatory=$true)][string]$ScriptPath,
  [Parameter(Mandatory=$true)][string]$OutputPath,
  [string]$Voice = 'Microsoft Zira Desktop',
  [ValidateRange(-10,10)][int]$Rate = 0
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $synth.SelectVoice($Voice)
  $synth.Rate = $Rate
  $synth.SetOutputToWaveFile($OutputPath)
  $synth.Speak([IO.File]::ReadAllText($ScriptPath))
} finally {
  $synth.Dispose()
}
