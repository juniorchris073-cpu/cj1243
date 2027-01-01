import { useEffect, useRef, useState } from 'react'
import { Download, Film, ImagePlus, Mic, Play, Square } from 'lucide-react'

type Props = { channel: 'CjsNews Hub' | 'Yawatoto'; defaultTitle?: string }
export default function VideoMaker({ channel, defaultTitle = '' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [title, setTitle] = useState(defaultTitle)
  const [script, setScript] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [status, setStatus] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [recording, setRecording] = useState(false)
  const [ratio, setRatio] = useState<'vertical' | 'landscape'>('vertical')
  const [duration, setDuration] = useState(30)
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => { setTitle(defaultTitle) }, [defaultTitle])
  useEffect(() => () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    if (videoUrl) URL.revokeObjectURL(videoUrl)
  }, [imageUrl, audioUrl, videoUrl])

  function onImage(file?: File) {
    if (!file) return
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    const img = new Image()
    img.onload = () => { imageRef.current = img }
    img.src = url
  }
  function onAudio(file?: File) {
    if (!file) return
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    const url = URL.createObjectURL(file)
    setAudioUrl(url)
    if (audioRef.current) audioRef.current.src = url
  }
  async function renderVideo() {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!title.trim() || !script.trim()) { setStatus('Add a video title and script first.'); return }
    if (!('MediaRecorder' in window) || !canvas.captureStream) { setStatus('Video export is not supported in this browser. Try the latest Chrome or Edge.'); return }
    if (recording) return
    setVideoUrl('')
    setStatus('Preparing your video…')
    const ctx = canvas.getContext('2d')
    if (!ctx) { setStatus('Could not start the video renderer.'); return }
    const w = ratio === 'vertical' ? 720 : 1280
    const h = ratio === 'vertical' ? 1280 : 720
    canvas.width = w; canvas.height = h
    const lines = script.split(/(?<=[.!?])\s+|\n+/).map(x => x.trim()).filter(Boolean)
    const scenes = lines.length ? lines : [script]
    const seconds = Math.max(12, Math.min(180, duration))
    const sceneMs = seconds * 1000 / scenes.length
    const canvasStream = canvas.captureStream(30)
    let combined: MediaStream = canvasStream
    let audioContext: AudioContext | null = null
    let source: MediaElementAudioSourceNode | null = null
    if (audioUrl && audioRef.current) {
      try {
        audioContext = new AudioContext()
        source = audioContext.createMediaElementSource(audioRef.current)
        const destination = audioContext.createMediaStreamDestination()
        source.connect(destination)
        source.connect(audioContext.destination)
        combined = new MediaStream([...canvasStream.getVideoTracks(), ...destination.stream.getAudioTracks()])
      } catch { setStatus('Audio could not be attached. Exporting video without narration.'); }
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm'
    const recorder = new MediaRecorder(combined, { mimeType: mime })
    const chunks: BlobPart[] = []
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      const url = URL.createObjectURL(blob)
      setVideoUrl(url); setRecording(false); setStatus('Your video is ready. Download the WebM file below.')
      canvasStream.getTracks().forEach(t => t.stop())
      combined.getTracks().forEach(t => t.stop())
      audioContext?.close()
    }
    recorder.start(250)
    setRecording(true)
    if (audioRef.current && audioUrl) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => setStatus('Allow audio playback in your browser, then try again.'))
    }
    const start = performance.now()
    let frame = 0
    const draw = (now: number) => {
      const elapsed = now - start
      const index = Math.min(scenes.length - 1, Math.floor(elapsed / sceneMs))
      const local = (elapsed % sceneMs) / sceneMs
      const hue = (225 + index * 27) % 360
      const gradient = ctx.createLinearGradient(0, 0, w, h)
      gradient.addColorStop(0, `hsl(${hue} 55% 20%)`)
      gradient.addColorStop(1, `hsl(${(hue + 45) % 360} 65% 38%)`)
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h)
      if (imageRef.current) {
        const img = imageRef.current
        const scale = Math.max(w / img.width, h / img.height)
        const iw = img.width * scale, ih = img.height * scale
        ctx.globalAlpha = .28
        ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih)
        ctx.globalAlpha = 1
      }
      ctx.fillStyle = 'rgba(0,0,0,.25)'
      ctx.fillRect(0, h * .12, w, h * .76)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#9ef0dc'
      ctx.font = `700 ${Math.round(w * .027)}px Arial`
      ctx.fillText(channel.toUpperCase(), w / 2, h * .19)
      ctx.fillStyle = '#ffffff'
      ctx.font = `800 ${Math.round(w * .055)}px Arial`
      const words = (index === 0 ? title : scenes[index]).split(/\s+/)
      const maxWidth = w * .82
      const rows: string[] = []
      let row = ''
      for (const word of words) {
        const test = row ? row + ' ' + word : word
        if (ctx.measureText(test).width > maxWidth && row) { rows.push(row); row = word } else row = test
      }
      if (row) rows.push(row)
      const visible = rows.slice(0, 5)
      const lineHeight = w * .07
      const y0 = h * .46 - (visible.length - 1) * lineHeight / 2
      visible.forEach((line, i) => ctx.fillText(line, w / 2, y0 + i * lineHeight))
      ctx.fillStyle = '#ffffffcc'
      ctx.font = `500 ${Math.round(w * .022)}px Arial`
      ctx.fillText(`SCENE ${index + 1} / ${scenes.length}`, w / 2, h * .82)
      ctx.fillStyle = '#ffffff35'; ctx.fillRect(w * .1, h * .87, w * .8, 8)
      ctx.fillStyle = '#9ef0dc'; ctx.fillRect(w * .1, h * .87, w * .8 * Math.min(1, elapsed / (seconds * 1000)), 8)
      frame++
      if (elapsed < seconds * 1000 && recorder.state === 'recording') requestAnimationFrame(draw)
      else if (recorder.state === 'recording') recorder.stop()
    }
    requestAnimationFrame(draw)
    stopRef.current = () => { if (recorder.state === 'recording') recorder.stop() }
  }

  return <section className="panel video-maker">
    <div className="video-maker-head"><div className="section-icon"><Film/></div><div><span className="eyebrow">FREE VIDEO EXPORTER · {channel.toUpperCase()}</span><h3>Turn your script into a video</h3><p className="muted">Build a downloadable video in your browser. Add your own image and narration; no paid credits or external AI service.</p></div></div>
    <label>Video title</label><input className="vm-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Enter the video title"/>
    <label>Script / captions (each sentence or line becomes a scene)</label><textarea className="vm-script" value={script} onChange={e=>setScript(e.target.value)} placeholder="Paste your narration script here…"/>
    <div className="vm-grid">
      <div><label><ImagePlus size={14}/> Background image (optional)</label><input type="file" accept="image/*" onChange={e=>onImage(e.target.files?.[0])}/></div>
      <div><label><Mic size={14}/> Narration audio (optional)</label><input type="file" accept="audio/*" onChange={e=>onAudio(e.target.files?.[0])}/></div>
    </div>
    <div className="vm-controls"><div><label>Video shape</label><select value={ratio} onChange={e=>setRatio(e.target.value as any)}><option value="vertical">Vertical · Shorts</option><option value="landscape">Landscape · YouTube</option></select></div><div><label>Length</label><select value={duration} onChange={e=>setDuration(Number(e.target.value))}><option value={30}>30 seconds</option><option value={60}>60 seconds</option><option value={90}>90 seconds</option><option value={180}>3 minutes</option></select></div><button className="btn primary" onClick={renderVideo} disabled={recording}><Play size={15}/>{recording ? 'Rendering…' : 'Create video'}</button>{recording&&<button className="btn secondary" onClick={()=>stopRef.current?.()}><Square size={14}/> Stop</button>}</div>
    <canvas ref={canvasRef} className="vm-canvas" />
    {status&&<p className="vm-status">{status}</p>}
    {videoUrl&&<div className="vm-result"><video src={videoUrl} controls/><a className="btn primary" href={videoUrl} download={(title||'cjs-video').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.webm'}><Download size={15}/> Download finished video</a></div>}
    <audio ref={audioRef} hidden/>
    <small className="vm-footnote">Exports WebM (Chrome/Edge supported). This is a real video file with animated scene cards; it is not a generative AI animation model. Your files stay in this browser unless you download them.</small>
  </section>
}
