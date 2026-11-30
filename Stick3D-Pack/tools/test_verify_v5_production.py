import copy
import tempfile
import unittest
import json
import subprocess
from pathlib import Path
from PIL import Image
from verify_v5_production import image_metrics, validate_metadata, inspect_video

class InspectionTests(unittest.TestCase):
    def test_actual_decode_and_sheet_paths_ignore_untrusted_story_identifiers(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);video=root/'clip.mp4';spec=root/'spec.json';output=root/'qa'
            subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=c=gray:s=1080x1920:r=30:d=1',
                '-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-y',str(video)],check=True)
            spec.write_text(json.dumps({'duration':1,'fps':30,'scenes':[{'id':'nested/../../escape',
                'shots':[{'id':'nested/../../escape','start':0,'end':1}]}]}),encoding='utf-8')
            report=inspect_video(video,spec,output)
            self.assertEqual(report['metadata']['frames'],30)
            self.assertTrue(report['decoded_all_frames'])
            self.assertTrue((output/'scene-00-shot-00.jpg').is_file())
            self.assertEqual(len(report['samples']),6)
            self.assertEqual(len(report['sheets']),1)
            self.assertIn('pending',report['visual_review'])

    def test_dark_and_clipped_images_are_measured_without_claiming_semantic_quality(self):
        dark=image_metrics(Image.new("RGB",(20,20),"black"))
        light=image_metrics(Image.new("RGB",(20,20),"white"))
        self.assertEqual(dark["dark_fraction"],1)
        self.assertEqual(light["bright_fraction"],1)
        self.assertEqual(dark["contrast_std"],0)

    def test_full_decode_count_and_fps_cannot_be_substituted_by_container_duration(self):
        probe={"streams":[{"codec_type":"video","width":1080,"height":1920,"codec_name":"h264",
            "pix_fmt":"yuv420p","avg_frame_rate":"30/1","nb_read_frames":"900","duration":"30"}]}
        self.assertEqual(validate_metadata(probe,{"duration":30,"fps":30})["frames"],900)
        for key,value in [("nb_read_frames","899"),("avg_frame_rate","60/1"),("width",720),("duration","29")]:
            broken=copy.deepcopy(probe);broken["streams"][0][key]=value
            with self.assertRaises(ValueError):
                validate_metadata(broken,{"duration":30,"fps":30})

if __name__=="__main__":
    unittest.main()

