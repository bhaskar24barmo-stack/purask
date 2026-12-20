# Scroll videos

Put your clips here with these names (rename your files to match, or edit video-manifest.json):

- scene1.mp4 (hero intro)
- scene2.mp4 (walk / turn)
- scene3.mp4 (fabric close-up)
- scene4.mp4 (showroom)
- scene5.mp4 (custom studio)
- scene6.mp4 (final call)

Also add for each: `sceneN-poster.jpg` (first frame, used as fallback and while loading), and ideally `sceneN-mobile.mp4` (720px wide).

## Prepare clips for smooth scrubbing (ffmpeg)
Every frame a keyframe, no audio:
```
ffmpeg -i input.mp4 -an -vf "scale=1280:-2" -c:v libx264 -g 1 -crf 24 -pix_fmt yuv420p -movflags +faststart scene1.mp4
ffmpeg -i input.mp4 -an -vf "scale=720:-2" -c:v libx264 -g 1 -crf 26 -pix_fmt yuv420p -movflags +faststart scene1-mobile.mp4
ffmpeg -i scene1.mp4 -frames:v 1 scene1-poster.jpg
```
Keep total desktop video under ~25 MB if possible; the agent may switch to image sequences if scrubbing is choppy on phones.
