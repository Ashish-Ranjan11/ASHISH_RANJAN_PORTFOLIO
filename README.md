# Ashish Ranjan, AI Engineer & Creative Designer

My personal site. It opens on a small old Delhi bookshop with my name painted over the door, and you scroll in through it.

**What is where**
- **The shop.** A ray-traced picture I modelled for this page, brought to life in a small WebGL shader: it shifts with the pointer, the creepers sway, the bulbs breathe, petals fall, and a layer of liquid drags about under the cursor. The gramophone plays.
- **Introduction**, corrected in red pen, over a small neural network that is really guessing.
- **Experience**, on a pin board put up while you watch. Four cursors do it together: one carries the papers in and ties the red thread, one types, one wires in the parts, and I press publish. Then the dark card grows until it is the whole screen. The wall and the pins are `tools/bookshop/wall.py`.
- **Selected work**, coming off a printing press. Ten sheets, two abreast, each with a short film about its project under wet glass. The dark that card leaves behind is printer's ink, and it drains away as you arrive, and the films come up misprinted before their colours fall into line. Scrolling pulls the paper up flat past you until it peels off at the top, over and back down behind; the pills put away everything but one kind of work (`src/data/areas.ts`), and a few paper birds follow the pointer. A sheet opens a full case file.
- **Tools of the trade**, as a metro map laid over Mumbai, with the sea along the top and north to the right. Projects are lines and tools are stations, so you can see what was used where. The network lives in `src/data/metro.ts`. The ground is drawn by `tools/metro/mumbai.py` and inked live in a shader, so the tide moves and the city gives under the cursor; phones get it printed once by `tools/metro/plate.py`. The shoreline comes from [DataMeet's ward boundaries](https://github.com/datameet/Municipal_Spatial_Data) (CC BY-SA 2.5 IN), and `public/shop/ground-*.webp`, `lamps-*.webp` and `city-*.webp` are shared under the same licence.
- **The ending**, on apricot paper. A line to finish that lands in my inbox table, a cassette with this year's GitHub contributions recorded on it (play it, wind it, or drag along the graph to read a day; each January gets a new tape), then the shop again as the sun goes down and the lamps go out. After that each visitor can leave one light in the dark for the next person. The lights, the visitor count and the notes people write to me are kept in Supabase (`supabase/schema.sql`); the page can add to those tables but not read the notes.

**Sound.** The music is written in code with Tone.js and starts as you step in where the browser allows it, or at your first tap, with a switch in the corner the whole way down. The films are silent. To use your own track, put a file you have the rights to in `public/audio/` and set its path in `src/lib/config.ts`.

**Built with** Next.js, three.js and React Three Fiber, GLSL, GSAP ScrollTrigger, Lenis, matter-js and Tone.js. The music is rendered ahead of time (`tools/score`). Type is Bodoni Moda, Instrument Serif and Bricolage Grotesque.

```bash
npm install
npm run dev                 # http://localhost:3000
npm run build && npm start
```

Project text lives in `src/data/projects.ts`. Any case file can be linked directly, for example `/#case-forge`.

`tools/bookshop` holds the Blender (`bpy`) scripts behind the shop pictures, and `tools/films` the page the project films are recorded from and the script that makes their sound. They are kept for reference; the site doesn't need them to run.

**Pictures in the films.** The project screens are the projects themselves, and the temple footage is Digi-Darshan's own hero video. The pagoda ([danielbuechele](https://www.flickr.com/photos/danielbuechele/6061409035/)) and the dahlia ([vultilion](https://www.flickr.com/photos/vultilion/6056698931/)) are CC BY 2.0, cropped and colour-graded, and the second pagoda in the FORGE film was pasted in on purpose. The Earth textures are NASA's. The remaining sample photos ship with scikit-image.
