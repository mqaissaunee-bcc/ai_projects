// ---------- chained lesson ----------
var RES='cb 00 71 35';
P.push({id:'journey',name:'Page load',proto:'',nodes:['PC','Resolver','Web server'],icons:['pc','server','server'],
 phases:['DNS resolution','TCP connection','HTTP exchange'],
 goals:['Put DNS, TCP and HTTP in the order a browser uses them.','Read a capture table: who spoke, when, with which protocol.','Follow one frame down through Ethernet, IP, transport and application layers.'],
 intro:'<strong>Loading a page</strong> takes three protocols in a row: DNS finds the address, TCP opens a connection, HTTP asks for the page. This lesson runs them as one capture.',
 steps:[
 {from:0,to:1,ph:0,proto:'DNS',title:'Standard query A example.com',stack:['UDP 53','DNS'],w:{l4:'udp',port:53},
  say:'The browser has a name but needs an address. It asks the resolver.',
  f:dnsHdr('7c 21','01 00','standard query, RD = 1','RD asks the resolver to do the full lookup.','00','00').concat(qname('00 01','A (IPv4 address)'))},
 {from:1,to:0,ph:0,proto:'DNS',title:'Query response A 192.0.2.10',stack:['UDP 53','DNS'],w:{l4:'udp',port:53},
  say:'The resolver replies with the address. See the DNS lesson for what it did behind the scenes.',
  f:dnsHdr('7c 21','81 80','response, RD, RA','','01','00').concat(qname('00 01','A'),[RRH('00 01','A','00 00 0e 10','00 04','TTL 3600, 4 bytes'),['Address','c0 00 02 0a','192.0.2.10','The browser now knows where to connect.']])},
 {from:0,to:2,ph:1,proto:'TCP',title:'51002 → 80 [SYN]',stack:['IPv4','TCP'],w:{l3:'06'},
  say:'With an address in hand, the browser opens a TCP connection to port 80.',
  f:tcp(true,'3a 1f 9c 00','client ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS)},
 {from:2,to:0,ph:1,proto:'TCP',title:'80 → 51002 [SYN, ACK]',stack:['IPv4','TCP'],w:{l3:'06'},
  say:'The server accepts and acknowledges.',
  f:tcp(false,'8e 44 d2 10','server ISN','3a 1f 9c 01','client ISN + 1','a0 12','40-byte header, SYN + ACK','',TCP_SYN_OPTS)},
 {from:0,to:2,ph:1,proto:'TCP',title:'51002 → 80 [ACK]',stack:['IPv4','TCP'],w:{l3:'06'},
  say:'The handshake completes. The connection is ready for data.',
  f:tcp(true,'3a 1f 9c 01','client ISN + 1','8e 44 d2 11','server ISN + 1','80 10','32-byte header, ACK','',TCP_OPTS)},
 {from:0,to:2,ph:2,proto:'HTTP',title:'GET / HTTP/1.1',stack:['TCP 80','HTTP'],
  say:'The browser sends its request over the new connection.',
  f:[S('Request line','GET / HTTP/1.1','Method, path, version.'),S('Host','Host: example.com','The name the user typed, so the server knows which site is wanted.'),S('Accept','Accept: text/html',''),['End of headers','0d 0a','blank line','']]},
 {from:2,to:0,ph:2,proto:'HTTP',title:'HTTP/1.1 200 OK (text/html)',stack:['TCP 80','HTTP'],
  say:'The server returns the page. The browser parses it and starts fetching whatever it references.',
  f:[S('Status line','HTTP/1.1 200 OK',''),S('Content-Type','Content-Type: text/html',''),S('Content-Length','Content-Length: 15',''),['End of headers','0d 0a','blank line',''],['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','The HTML the browser will render.']]}],
 quiz:[
 {q:'A browser is given a URL it has never visited. Which protocol does it use first?',a:['DNS','TCP','HTTP','TLS'],why:'It cannot open a connection until it has an IP address.'},
 {q:'In a capture of a page load, which frames come immediately before the HTTP GET?',a:['The TCP three-way handshake','The HTTP response','A DHCP Discover','An ARP reply from the web server'],why:'HTTP/1.1 runs over TCP, so SYN, SYN-ACK and ACK come first.'}]});

// ---------- overview cards: [full name, layer, default port, transport, data format, defined in, [OSI layer numbers]] ----------
var OV={
 journey:['Loading a web page','Layers 2 to 7','53 and 80','UDP, then TCP','Binary (DNS, TCP) and text (HTTP)','RFC 1035, 9293, 9112',[2,3,4,7]],
 dhcp:['Dynamic Host Configuration Protocol','Application (Layer 7)','67 server, 68 client','UDP','Binary: fixed header + options','RFC 2131, 2132',[7]],
 arp:['Address Resolution Protocol','Data link (Layer 2)','None (EtherType 0x0806)','Directly over Ethernet','Binary, 28 bytes','RFC 826',[2]],
 dns:['Domain Name System','Application (Layer 7)','53','UDP; TCP for large answers','Binary: header + records','RFC 1034, 1035',[7]],
 tcp:['Transmission Control Protocol','Transport (Layer 4)','None (IP protocol 6)','IP','Binary, 20 to 60 byte header','RFC 9293',[4]],
 http:['Hypertext Transfer Protocol','Application (Layer 7)','80','TCP','Text: headers + optional body','RFC 9110, 9112',[7]],
 tls:['Transport Layer Security 1.3','Between transport and application (Layer 6)','443 with HTTP','TCP','Binary records','RFC 8446',[6]],
 tls12:['Transport Layer Security 1.2','Between transport and application (Layer 6)','443 with HTTP','TCP','Binary records','RFC 5246',[6]],
 quic:['QUIC','Transport (Layer 4)','443','UDP','Binary, almost entirely encrypted','RFC 9000, 9001; HTTP/3 is RFC 9114',[4]],
 ssh:['Secure Shell','Application (Layer 7)','22','TCP','Text banner, then binary packets','RFC 4251 to 4254',[7]],
 smtp:['Simple Mail Transfer Protocol','Application (Layer 7)','25 relay, 587 submission','TCP','Text','RFC 5321; STARTTLS is RFC 3207',[7]],
 doh:['DNS over HTTPS','Application (Layer 7)','443','TCP with HTTP/2, or QUIC with HTTP/3','DNS wire format inside HTTP','RFC 8484',[7]],
 dnssec:['DNS Security Extensions','Application (Layer 7)','53','UDP; TCP for large answers','DNS records','RFC 4033 to 4035',[7]],
 wpa3:['Wi-Fi Protected Access 3','Data link (Layer 2)','None','802.11 frames','Binary','IEEE 802.11; Dragonfly is RFC 7664',[2]],
 dot1x:['Port-based network access control','Data link (Layer 2) and application (Layer 7)','RADIUS: 1812','EAPOL on Ethernet; RADIUS on UDP','Binary','IEEE 802.1X; RFC 2865, 3579, 3748',[2,7]],
 krb:['Kerberos version 5','Application (Layer 7)','88','UDP or TCP','ASN.1 DER','RFC 4120',[7]],
 ipsec:['IP Security (IKEv2 + ESP)','Network (Layer 3)','IKE: 500, or 4500 behind NAT','UDP for IKE; ESP is IP protocol 50','Binary','RFC 7296, 4303',[3]],
 wg:['WireGuard','Network (Layer 3) tunnel','51820 by convention','UDP','Binary, four message types','WireGuard paper (Donenfeld, 2017)',[3]],
 arpspoof:['ARP cache poisoning','Data link (Layer 2)','None','Ethernet','Forged ARP replies','Defense: Dynamic ARP Inspection',[2]],
 dnspoison:['DNS cache poisoning','Application (Layer 7)','53','UDP','Forged DNS responses','Defenses: RFC 5452, DNSSEC',[7]],
 downgrade:['Protocol downgrade','Between transport and application (Layer 6)','443','TCP','Edited TLS handshake','Defense: RFC 8446 section 4.1.3',[6]],
 eviltwin:['Rogue access point','Data link (Layer 2)','None','802.11 frames','Forged management frames','Defenses: 802.11w, WPA3, 802.1X',[2]]
};

// ---------- full-frame builder: adds the Ethernet / IP / transport headers below each payload ----------
var WRAP={journey:{l4:'tcp',port:80},dns:{l4:'udp',port:53},tcp:{l3:'06'},http:{l4:'tcp',port:80},tls:{l4:'tcp',port:443},tls12:{l4:'tcp',port:443},
 quic:{l4:'udp',port:443},ssh:{l4:'tcp',port:22},smtp:{l4:'tcp',port:587},doh:{l4:'tcp',port:443},dnssec:{l4:'udp',port:53},
 krb:{l4:'udp',port:88,lan:true},ipsec:{l4:'udp',port:500,eph:500},wg:{l4:'udp',port:51820,eph:51820},downgrade:{l4:'tcp',port:443}};
var ADDR={journey:[PCI,RES,WEB],dns:[PCI,RES,'c0 05 06 1e','c0 00 02 35'],tcp:[PCI,WEB],http:[PCI,WEB],tls:[PCI,WEB],tls12:[PCI,WEB],quic:[PCI,WEB],
 ssh:[PCI,'c0 00 02 16'],smtp:[PCI,'c0 00 02 19'],doh:[PCI,RES],dnssec:[PCI,RES,'c0 00 02 35','c0 05 06 1e'],
 dot1x:[null,'c0 a8 01 02','c0 a8 01 0a'],krb:[PCI,'c0 a8 01 0a','c0 a8 01 14'],ipsec:['c6 33 64 01','cb 00 71 01'],wg:['c6 33 64 07','cb 00 71 07'],
 dnspoison:[RES,EVIL_IP,'c0 00 02 35'],downgrade:[PCI,null,WEB]};
BY0('doh').steps[0].w={l4:'udp',port:53};
BY0('ipsec').steps[4].w={l3:'32'};
BY0('krb').steps[4].w={none:true}; BY0('krb').steps[5].w={none:true};
[3,4,5].forEach(function(k){BY0('dot1x').steps[k].w={l4:'udp',port:1812,eph:49152,lan:true};});
BY0('krb').steps.forEach(function(s,k){if(k<4)s.stack=['UDP 88','Kerberos'];});
(function(){var d=BY0('dnspoison').steps;d[0].w={l4:'udp',sp:'9c 41',dp:'00 35'};d[1].w={l3:'11'};d[2].w={l2:true};d[3].w={l3:'11'};
 var g=BY0('downgrade').steps;g[0].w={l4:'tcp',port:443,ipto:2};g[1].w={l4:'tcp',port:443,ipfrom:0};
 var x=BY0('dot1x').steps,sw='02 00 5e 10 00 01';
 x[1].f=[['Destination MAC',PCM,m(PCM),''],['Source MAC',sw,m(sw),'The switch port.']].concat(x[1].f);
 x[2].f=[['Destination MAC','01 80 c2 00 00 03','PAE group address',''],['Source MAC',PCM,m(PCM),'']].concat(x[2].f);
 x[6].f=[['Destination MAC',PCM,m(PCM),''],['Source MAC',sw,m(sw),'']].concat(x[6].f);})();

function BY0(id){for(var i=0;i<P.length;i++)if(P[i].id===id)return P[i];}
function L(name,arr){arr.forEach(function(f){f.L=name;});return arr;}
function blen(spec){if(spec.slice(0,2)==='s:')return spec.length-2;var n=0;spec.split(' ').forEach(function(t){if(!t)return;if(t.charAt(0)==='+')n+=parseInt(t.slice(1),10);else n++;});return n;}
function hx(n,bytes){var s=(n>>>0).toString(16);while(s.length<bytes*2)s='0'+s;return s.match(/../g).join(' ');}
function ipsum(bytes){var s=0;for(var i=0;i<bytes.length;i+=2)s+=(bytes[i]<<8)|bytes[i+1];while(s>>16)s=(s&0xffff)+(s>>16);return (~s)&0xffff;}
var LOWER=/^(Ethernet|IPv4|IPv6|TCP|UDP|802\.11)/;
function wrapLesson(p){
  var W=WRAP[p.id]||{}, A=ADDR[p.id]||[], SEQ={}, ipid=0x1c46, t=0;
  function nmac(i){return i===0?PCM:'02 00 5e 10 00 '+hx(i,1);}
  p.steps.forEach(function(s){
    var w=s.w||W, gen=[], chips=s.stack.slice(), pay=0;
    s.f.forEach(function(f){pay+=blen(f[1]);}); s.pay=pay;
    var has=function(n){return s.f.some(function(f){return f[0]===n;});};
    var tagIf=function(anchor,names,layer,re){if(!has(anchor))return;s.f.forEach(function(f){if(!f.L&&(names.indexOf(f[0])>=0||(re&&re.test(f[0]))))f.L=layer;});};
    tagIf('Frame control',['Frame control','Duration','Destination MAC','Source MAC','BSSID','Sequence control'],'802.11');
    tagIf('EtherType',['Destination MAC','Source MAC','EtherType'],'Ethernet');
    tagIf('Version, header length, DSCP',['Version, header length, DSCP','Total length','ID, flags, fragment offset','TTL','Protocol','Header checksum','Source IP','Destination IP'],'IPv4');
    tagIf('UDP length',['Source port','Destination port','UDP length','UDP checksum'],'UDP');
    tagIf('Urgent pointer',['Source port','Destination port','Sequence number','Acknowledgment number','Header length + flags','Window','Checksum','Urgent pointer'],'TCP',/^Options?:/);
    if(!w.none&&(w.l4||w.l3||w.l2)){
      var a=w.ipfrom!=null?w.ipfrom:s.from, b=w.ipto!=null?w.ipto:s.to, lan=!!(W.lan||w.lan), l4=[], l4len=0, proto=w.l3;
      if(w.l4){
        var up=a<b, eph=w.eph||51002, sp=w.sp?num(w.sp):(up?eph:w.port), dp=w.dp?num(w.dp):(up?w.port:eph);
        chips=chips.filter(function(c){return !/^(TCP|UDP)\b/.test(c);});
        if(w.l4==='udp'){
          proto='11'; l4len=8;
          l4=L('UDP',[['Source port',hx(sp,2),String(sp),sp>=49152||sp===51002?'An ephemeral port picked by the sender for this exchange.':''],
            ['Destination port',hx(dp,2),String(dp),''],
            ['Length',hx(8+pay,2),(8+pay)+' bytes','UDP header plus data.'],
            ['Checksum','7a 0c','illustrative','Covers the UDP header, the data and the IP addresses.']]);
          chips.unshift('UDP '+sp+' → '+dp);
        } else {
          proto='06'; l4len=20;
          if(SEQ[a]==null){SEQ[a]=0x3a1f9c01;} if(SEQ[b]==null){SEQ[b]=0x8e44d211;}
          l4=L('TCP',[['Source port',hx(sp,2),String(sp),sp===eph?'An ephemeral port picked by the client for this connection.':''],
            ['Destination port',hx(dp,2),String(dp),''],
            ['Sequence number',hx(SEQ[a],4),'0x'+hx(SEQ[a],4).replace(/ /g,''),'Position of this segment’s first byte in the sender’s stream. The handshake that set it up is in the TCP lesson.'],
            ['Acknowledgment number',hx(SEQ[b],4),'0x'+hx(SEQ[b],4).replace(/ /g,''),'The next byte expected from the other side.'],
            ['Header length + flags','50 18','20-byte header, PSH + ACK',''],
            ['Window','fa f0','64240','How much more data this side can take.'],
            ['Checksum','5d 2e','illustrative',''],
            ['Urgent pointer','00 00','unused','']]);
          SEQ[a]=(SEQ[a]+pay)>>>0;
          chips.unshift('TCP '+sp+' → '+dp);
        }
      }
      if(!w.l2){
        var src=w.src||A[a], dst=w.dst||A[b], tot=20+l4len+pay, id=ipid++, ttl=w.ttl||64;
        var hb=[0x45,0,tot>>8,tot&255,id>>8,id&255,0x40,0,ttl,parseInt(proto,16),0,0].concat(src.split(' ').map(function(h){return parseInt(h,16);}),dst.split(' ').map(function(h){return parseInt(h,16);}));
        var cs=ipsum(hb);
        chips=chips.filter(function(c){return !/^IPv4/.test(c);});
        gen=L('IPv4',[['Version, header length, DSCP','45 00','IPv4, 20-byte header',''],
          ['Total length',hx(tot,2),tot+' bytes','This header and everything after it.'],
          ['ID, flags, fragment offset',hx(id,2)+' 40 00','Don’t Fragment set',''],
          ['TTL',hx(ttl,1),String(ttl),'Decremented by every router. At zero the packet is dropped.'],
          ['Protocol',proto,{'11':'17 = UDP','06':'6 = TCP','32':'50 = ESP','01':'1 = ICMP','02':'2 = IGMP','59':'89 = OSPF'}[proto],'Which protocol the payload belongs to.'],
          ['Header checksum',hx(cs,2),'0x'+hx(cs,2).replace(' ',''),'Computed over these 20 bytes. Every router recalculates it after lowering the TTL.'],
          ['Source IP',src,ipt(src),''],
          ['Destination IP',dst,ipt(dst),'']]).concat(l4);
        chips.unshift('IPv4');
      }
      var sm,dm,sw='',dw='';
      if(lan){sm=nmac(s.from);dm=nmac(s.to);}
      else if(s.to===0){sm=RTM;dm=PCM;sw='The local router. Traffic from outside arrives through it, whatever its original sender.';}
      else{sm=nmac(s.from);dm=s.from===0?RTM:'00 00 5e 00 01 '+hx(s.from,1);dw='The sender’s default gateway. MAC addresses only cover one hop; each router rewrites them.';}
      if(w.smac)sm=w.smac; if(w.dmac){dm=w.dmac;dw=w.dmacWhy||'';} var et=w.et||['08 00','IPv4'];
      gen=L('Ethernet',[['Destination MAC',dm,dm===BC?'broadcast':m(dm),dw],['Source MAC',sm,m(sm),sw],['EtherType',et[0],et[1],'Tells the receiver which protocol the frame carries.']]).concat(gen);
      chips=chips.filter(function(c){return !/^Ethernet/.test(c);}); chips.unshift('Ethernet');
    }
    var rest=chips.filter(function(c){return !LOWER.test(c);}), label=rest.slice(-2).join(' / ')||chips[chips.length-1];
    s.f.forEach(function(f){if(!f.L)f.L=label;});
    s.f=gen.concat(s.f); s.stack=chips;
    s.size=0; s.f.forEach(function(f){s.size+=blen(f[1]);});
    var fv=function(n){for(var i=0;i<s.f.length;i++)if(s.f[i][0]===n)return s.f[i][2];return null;};
    s.src=fv('Source IP')||p.nodes[s.from]; s.dst=fv('Destination IP')||p.nodes[s.to];
    if(s.t!=null)t=s.t; s.time=t; t+=0.006+((s.size*7)%23)/1000;
  });
}
