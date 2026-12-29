import imageio_ffmpeg as ff
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[2]
for h,bps,abr,fps in [(720,2520,144,30),(360,510,80,24),(240,192,56,20),(144,99,40,15)]:
 out=root/f'light310-{h}.mp4'
 subprocess.run([ff.get_ffmpeg_exe(),'-y','-loglevel','error','-i','light310.mp4','-vf',f'fps={fps},scale=-2:{h}:flags=lanczos','-c:v','libx264','-threads','8','-preset','fast','-pix_fmt','yuv420p','-profile:v','high','-g',str(fps*2),'-b:v',str(bps)+'k','-maxrate',str(int(bps*1.55))+'k','-bufsize',str(bps*2)+'k','-c:a','aac','-b:a',str(abr)+'k','-movflags','+faststart',str(out)],check=True)
 print(out.name,out.stat().st_size,flush=True)
