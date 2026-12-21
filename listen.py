import multiprocessing
multiprocessing.freeze_support()
import sys, io
from faster_whisper import WhisperModel
model = WhisperModel(sys.argv[1], device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
segments, _ = model.transcribe(io.BytesIO(sys.stdin.buffer.read()), beam_size=1)
print(" ".join(segment.text for segment in segments).strip())
