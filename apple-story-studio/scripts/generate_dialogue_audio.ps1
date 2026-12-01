Add-Type -AssemblyName System.Speech
$outDir = "c:\Users\Rahul\OneDrive\Desktop\Yt Videos\apple-story-studio\public\audio"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Make-VoiceWav($voiceName, $rate, $text, $outFile) {
  $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $synth.SelectVoice($voiceName)
  $synth.Rate = $rate
  $synth.SetOutputToWaveFile($outFile)
  $synth.Speak($text)
  $synth.Dispose()
  Write-Host "Created: $outFile"
}

Make-VoiceWav "Microsoft David Desktop" 2 "Starting the morning with a steady walk." "$outDir\scene1_walk.wav"
Make-VoiceWav "Microsoft David Desktop" 3 "Whoa! Running late for coffee!" "$outDir\scene2_run.wav"
Make-VoiceWav "Microsoft David Desktop" 2 "Made it!" "$outDir\scene3_man.wav"
Make-VoiceWav "Microsoft Zira Desktop" 3 "Right on time! Coffee is ready." "$outDir\scene3_woman.wav"
