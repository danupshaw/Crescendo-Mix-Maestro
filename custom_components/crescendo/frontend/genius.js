/** Locally constructed Genius links. No lookup, no claim of a verified match.
 * Return null for missing/unsupported metadata; never accept a URL as input.
 */
export function geniusSlug(value) {
 if(typeof value!=="string"||!value.trim()||value.length>500||/https?:\/\//i.test(value))return null;
 const normalized=value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/['’‘.,]/g,"").replace(/&/g," and ");
 // Non-Latin scripts require reliable provider identifiers, not lossy slugs.
 if(/[^\x00-\x7f]/.test(normalized.replace(/[–—…“”]/g,"-")))return null;
 const slug=normalized.replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 return slug?slug[0].toUpperCase()+slug.slice(1):null;
}
export function geniusLinks({artist,title,album}={}){
 const a=geniusSlug(artist),t=geniusSlug(title),b=geniusSlug(album),base="https://genius.com/";
 return {artist:a?base+"artists/"+a:null,song:a&&t?base+a+"-"+t.toLowerCase()+"-lyrics":null,album:a&&b?base+"albums/"+a+"/"+b:null};
}
