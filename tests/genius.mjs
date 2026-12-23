import assert from 'node:assert/strict';
import fs from 'node:fs';
const {geniusLinks,geniusSlug}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(new URL('../custom_components/crescendo/frontend/genius.js',import.meta.url))).toString('base64'));
const fixtures=[
['Adele','Hello','Adele-hello-lyrics'],
['Queen','Bohemian Rhapsody','Queen-bohemian-rhapsody-lyrics'],
['Nitty Gritty Dirt Band',"Fishin’ in the Dark",'Nitty-gritty-dirt-band-fishin-in-the-dark-lyrics'],
["Guns N' Roses","Sweet Child O' Mine",'Guns-n-roses-sweet-child-o-mine-lyrics'],
['AC/DC','Back in Black','Ac-dc-back-in-black-lyrics'],
['Blink-182',"What's My Age Again?",'Blink-182-whats-my-age-again-lyrics'],
['Earth, Wind & Fire','September','Earth-wind-and-fire-september-lyrics'],
['Simon & Garfunkel','The Sound of Silence','Simon-and-garfunkel-the-sound-of-silence-lyrics'],
['Outkast','Hey Ya!','Outkast-hey-ya-lyrics'],
['The Beatles',"When I'm Sixty-Four",'The-beatles-when-im-sixty-four-lyrics'],
['U2','One','U2-one-lyrics'],
['Dolly Parton','9 to 5','Dolly-parton-9-to-5-lyrics'],
['R.E.M.','Losing My Religion','Rem-losing-my-religion-lyrics'],
['P!nk','What About Us','P-nk-what-about-us-lyrics'],
['Ke$ha','Tik Tok','Ke-ha-tik-tok-lyrics'],
['*NSYNC','Bye Bye Bye','Nsync-bye-bye-bye-lyrics'],
['Beyoncé','Halo','Beyonce-halo-lyrics'],
['Mötley Crüe','Kickstart My Heart','Motley-crue-kickstart-my-heart-lyrics'],
['a-ha','Take on Me','A-ha-take-on-me-lyrics'],
['Florence + the Machine','Dog Days Are Over','Florence-the-machine-dog-days-are-over-lyrics'],
["The B-52's",'Love Shack','The-b-52s-love-shack-lyrics'],
['3 Doors Down','Kryptonite','3-doors-down-kryptonite-lyrics']];
for(const [artist,title,slug] of fixtures)assert.equal(geniusLinks({artist,title}).song,'https://genius.com/'+slug);
assert.deepEqual(geniusLinks({artist:'Nitty Gritty Dirt Band',album:'Hold On'}),{song:null,artist:'https://genius.com/artists/Nitty-gritty-dirt-band',album:'https://genius.com/albums/Nitty-gritty-dirt-band/Hold-on'});
assert.equal(geniusLinks({title:'No artist'}).song,null);
assert.equal(geniusSlug('日本語'),null);
assert.equal(geniusSlug('https://other.test/'),null);
assert.equal(geniusSlug(' /One  -- two! $ '),'One-two');
console.log('22 approved song URLs, artist/album URLs, missing metadata and URL safety passed');
