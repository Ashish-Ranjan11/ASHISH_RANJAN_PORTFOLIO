# Ashish Ranjan, AI Engineer & Creative Designer

My personal site. It opens on a small old Delhi bookshop with my name painted over the door, and you scroll in through it.

**What is where**
- **The shop.** A ray-traced picture I modelled for this page, brought to life in a small WebGL shader: it shifts with the pointer, the creepers sway, the bulbs breathe, petals fall, and a layer of liquid drags about under the cursor. The gramophone plays.
- **Introduction**, corrected in red pen, over a small neural network that is really guessing.
- **Experience**, told as a case in the darkroom behind the shop. Ink runs into a sheet and leaves the job behind; next to it each model takes one piece of evidence, marks what gives it away and stamps it. The room is `tools/bookshop/darkroom.py`.
- **Selected work.** Ten projects as glass cards round a flowering stem, with a neural graph behind. Each card plays a short film about its project, and no two share a look. A card opens a full case file.
- **Tools of the trade**, as a metro map laid over Mumbai, with the sea along the top and north to the right. Projects are lines and tools are stations, so you can see what was used where. The network lives in `src/data/metro.ts`. The ground is drawn by `tools/metro/mumbai.py` and inked live in a shader, so the tide moves and the city gives under the cursor; phones get it printed once by `tools/metro/plate.py`. The shoreline comes from [DataMeet's ward boundaries](https://github.com/datameet/Municipal_Spatial_Data) (CC BY-SA 2.5 IN), and `public/shop/ground-*.webp`, `lamps-*.webp` and `city-*.webp` are shared under the same licence.
- **Beyond the code**, a storybook. A quill writes the pages in, each chapter's picture stands up as a paper cut-out, the last word of a chapter jumps over to start the next, and at the end the book goes back on the shelf.
- **Get in touch**, a leather wallet with four cards.
- **Closing time.** A line to finish that opens an email to me, a cassette you can wind by hand, then the shop again as the sun goes down and the lamps go out. After that each visitor can leave one light in the dark for the next person. The lights, the visitor count and the notes people write to me are kept in Supabase (`supabase/schema.sql`); the page can add to those tables but not read the notes.

**Sound.** The music is written in code with Tone.js and stays off until you press play. The films are silent. To use your own track, put a file you have the rights to in `public/audio/` and set its path in `src/lib/config.ts`.

**Built with** Next.js, three.js and React Three Fiber, GLSL, GSAP ScrollTrigger, Lenis, matter-js and Tone.js. The music and the pages of the book are rendered ahead of time (`tools/score`, `tools/book`). Type is Bodoni Moda and Bricolage Grotesque. `Silk` comes from React Bits.

```bash
npm install
npm run dev                 # http://localhost:3000
npm run build && npm start
```

Project text lives in `src/data/projects.ts`. Any case file can be linked directly, for example `/#case-forge`.

`tools/bookshop` holds the Blender (`bpy`) scripts behind the shop, wall and leather pictures, and `tools/films` the page the project films are recorded from and the script that makes their sound. They are kept for reference; the site doesn't need them to run.

**Pictures in the films.** The project screens are the projects themselves, and the temple footage is Digi-Darshan's own hero video. The pagoda ([danielbuechele](https://www.flickr.com/photos/danielbuechele/6061409035/)) and the dahlia ([vultilion](https://www.flickr.com/photos/vultilion/6056698931/)) are CC BY 2.0, cropped and colour-graded, and the second pagoda in the FORGE film was pasted in on purpose. The Earth textures are NASA's. The remaining sample photos ship with scikit-image.
