import sherpa_onnx as so,numpy as np
D='../../tts/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
T=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin'),num_threads=4,provider='cpu')))
def mow(t,sid,speed=1.0,steps=16):
    g=so.GenerationConfig();g.sid=sid;g.num_steps=steps;g.speed=speed;g.extra['lang']='pl'
    a=T.generate(t,g);x=np.array(a.samples,np.float32);i=np.flatnonzero(abs(x)>.012*abs(x).max());return x[max(0,i[0]-800):i[-1]+3000],a.sample_rate
