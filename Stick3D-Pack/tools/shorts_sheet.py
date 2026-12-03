"""Build a labeled contact sheet and compact visual metrics from selected frames."""
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw
from verify_v5_production import image_metrics


def main():
    directory, output, fps, frames = sys.argv[1:]
    files = sorted(Path(directory).glob('*.png'))
    indices = [int(v) for v in frames.split(',')]
    if not files or len(files) != len(indices):
        raise ValueError('Sample count does not match contact sheet plan')
    columns = min(5, len(files))
    sheet = Image.new('RGB', (columns * 164, math.ceil(len(files) / columns) * 306), '#111d2a')
    draw = ImageDraw.Draw(sheet)
    samples = []
    warnings = []
    for index, (frame, file) in enumerate(zip(indices, files)):
        with Image.open(file) as source:
            tile = source.convert('RGB').resize((160, 284), Image.Resampling.LANCZOS)
        x, y = (index % columns) * 164 + 2, (index // columns) * 306 + 2
        sheet.paste(tile, (x, y))
        draw.text((x+5,y+287),f'{frame / int(fps):.2f}s | frame {frame}',fill='white')
        metrics = image_metrics(tile)
        samples.append({'frame': frame, **metrics})
        if metrics['dark_fraction'] > .8 or metrics['bright_fraction'] > .65:
            warnings.append({'frame':frame,'code':'exposure'})
    sheet.save(output, quality=92)
    Path(output).with_suffix('.json').write_text(json.dumps({'samples': samples, 'warnings':warnings}, indent=2), encoding='utf-8')
    print(json.dumps({'contactSheet': output, 'samples': len(samples), 'exposureWarnings':len(warnings)}))


if __name__ == '__main__':
    main()
