'use strict';
window.TMB = {};
TMB.shuffle = (items,random=Math.random) => { const arr=[...items]; for(let i=arr.length-1;i>0;i--){const j=Math.floor(random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]];} return arr; };
// Start and subsequent draws are shuffled across decades rather than exhausting one decade at a time.
TMB.mix = (tracks,random=Math.random) => {
 const buckets = new Map(); for(const t of tracks){ const decade=Math.floor(t.year/10); if(!buckets.has(decade)) buckets.set(decade,[]); buckets.get(decade).push(t); }
 const all=[...buckets.values()].map(b=>TMB.shuffle(b,random)); const result=[];
 while(all.some(b=>b.length)) for(const b of TMB.shuffle(all.filter(b=>b.length),random)) result.push(b.pop());
 return result;
};
TMB.validSlots = (cards,year) => Array.from({length:cards.length+1},(_,i)=>i).filter(i=>(i===0||cards[i-1].year<=year)&&(i===cards.length||cards[i].year>=year));

// A link never triggers a request here. The DJ decides whether to open it.
TMB.trackId = input => {
 if(input==null || input==='') return '';
 if(typeof input!=='string') throw Error('Ungültiger Spotify-Link.');
 const match=input.trim().match(/^(?:https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/|spotify:track:)?([a-zA-Z0-9]{22})(?:\?[^#\s]*)?$/);
 if(!match) throw Error('Bitte einen Spotify-Titellink oder eine Track-ID eintragen.');
 return match[1];
};
TMB.spotifyLink = ({artist,title,spotifyId}) => {
 if(spotifyId) return 'https://open.spotify.com/track/'+TMB.trackId(spotifyId);
 const words=(artist+' '+title).replace(/[/\\]+/g,' ').replace(/\s+/g,' ').trim();
 return 'https://open.spotify.com/search/'+encodeURIComponent(words.toWellFormed?.() ?? words).replaceAll("'",'%27');
};
TMB.filtered = (level,genre,period) => TMB.hits.filter(t=>
 t.level<=level &&
 (genre==='all'||(genre==='intl'?!t.tags.includes('d'):t.tags.includes(genre))) &&
 (period==='all'||(period==='old'?t.year<1960:Math.floor(t.year/10)*10===Number(period)))
);

// CSV exports are processed entirely on this device. Album dates may refer to reissues.
TMB.readPlaylist = function(text){
 const raw=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const separator=raw.split('\n',1)[0].includes(';')?';':',';
 const rows=[];
 let row=[],field='',quoted=false;
 for(let i=0;i<raw.length;i++){
  const ch=raw[i];
  if(ch==='"'){
   if(quoted && raw[i+1]==='"'){field+='"';i++;}
   else quoted=!quoted;
  }else if(!quoted && (ch===separator||ch==='\n')){
   row.push(field.trim());field='';
   if(ch==='\n'){if(row.some(Boolean))rows.push(row);row=[];}
  }else field+=ch;
 }
 if(quoted)throw Error('Nicht geschlossenes Anführungszeichen in der CSV-Datei.');
 row.push(field.trim());if(row.some(Boolean))rows.push(row);
 const headers=(rows.shift()||[]).map(h=>h.toLowerCase());
 const find=(...names)=>headers.findIndex(h=>names.includes(h));
 const artist=find('artist','artist name(s)','artist name','artists','interpret');
 const title=find('title','track name','titel');
 const year=find('year','release date','release year','jahr');
 const id=find('spotify','track uri','spotify uri','spotify id','track id','track url','spotify url');
 if([artist,title,year].includes(-1))throw Error('CSV braucht Spalten für Interpret, Titel und Jahr.');
 return rows.map(cols=>({
  artist:cols[artist],title:cols[title],spotify:cols[id],
  year:Number(cols[year]?.match(/^(\d{4})(?:-\d\d(?:-\d\d)?)?$/)?.[1])
 }));
};
