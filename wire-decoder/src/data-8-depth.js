// ---------- extra depth for the security lessons, and a chained HTTPS lesson ----------
function ins(id,at,steps){var p=BY0(id);Array.prototype.splice.apply(p.steps,[at,0].concat(steps));}
function fld(step,name){for(var i=0;i<step.f.length;i++)if(step.f[i][0]===name)return step.f[i];}
function tcp443(a){a[0][1]=a[0][1]==='00 50'?'01 bb':a[0][1];a[1][1]=a[1][1]==='00 50'?'01 bb':a[1][1];
  [a[0],a[1]].forEach(function(f){if(f[1]==='01 bb')f[2]='443 (HTTPS)';});return a;}
var NST=[['Record header','17 03 03 00 ea','“Application Data”, 234 bytes',''],
 ['Handshake header','04 00 00 d5','NewSessionTicket, 213 bytes','','e'],
 ['Ticket lifetime','00 02 a3 00','172800 seconds (2 days)','','e'],
 ['Ticket age add','6c 1e 90 a7','random offset','Hides how old the ticket is when it is reused, so visits cannot be linked by ticket age.','e'],
 ['Ticket nonce','08 00 00 00 00 00 00 00 00','8 bytes','','e'],
 ['Ticket','00 c0 5a 13 +190','192 opaque bytes','Lets the browser resume this session later without a full handshake. Only the server can read it.','e'],
 ['Extensions','00 00','none','','e'],['Inner content type','16','22 = Handshake','','e'],['AEAD tag','a7 20 4e 9c +12','16 bytes','']];
var CLOSE=[['Record header','17 03 03 00 13','“Application Data”, 19 bytes',''],
 ['Alert level','01','warning','','e'],
 ['Alert description','00','close_notify','An authenticated goodbye. Without it, an attacker could cut the TCP connection early and make a truncated response look complete.','e'],
 ['Inner content type','15','21 = Alert','','e'],['AEAD tag','0e 6b f2 18 +12','16 bytes','']];
var HTTPS_RESP=[['Record header','17 03 03 00 60','Application Data, 96 bytes',''],
 S('Status line','HTTP/1.1 200 OK','','e'),S('Content-Type','Content-Type: text/html','','e'),S('Content-Length','Content-Length: 15','','e'),
 ['End of headers','0d 0a','blank line','','e'],['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','','e'],
 ['Inner content type','17','23 = Application Data','','e'],['AEAD tag','4d 92 7a 3f +12','16 bytes','']];

(function(){
 var tls=BY0('tls'), T=tls.steps;
 // HTTPS as one capture
 P.push({id:'https',name:'HTTPS',proto:'TLSv1.3',nodes:['PC','Resolver','Web server'],icons:['pc','server','server'],
  phases:['DNS lookup','TCP handshake','TLS handshake','Encrypted exchange'],
  goals:['Put DNS, TCP, TLS and HTTP in order for a secure page load.','Point to exactly where encryption begins.','List what an observer still learns from an HTTPS visit.'],
  intro:'<strong>HTTPS</strong> is HTTP inside TLS. This capture runs the whole visit: an unencrypted DNS lookup, a TCP handshake to port 443, the TLS handshake, then requests and responses nobody on the path can read.',
  steps:[
  {from:0,to:1,ph:0,proto:'DNS',title:'Standard query A example.com',stack:['UDP 53','DNS'],w:{l4:'udp',port:53},
   say:'The lookup is the same as for plain HTTP, and just as visible. HTTPS does not hide which site you are about to visit from anyone watching DNS.',
   f:dnsHdr('7c 21','01 00','standard query, RD = 1','','00','00').concat(qname('00 01','A (IPv4 address)'))},
  {from:1,to:0,ph:0,proto:'DNS',title:'Query response A 192.0.2.10',stack:['UDP 53','DNS'],w:{l4:'udp',port:53},
   say:'The address comes back, unauthenticated. If it were forged, the TLS certificate check in a moment is what would catch it.',
   f:dnsHdr('7c 21','81 80','response, RD, RA','','01','00').concat(qname('00 01','A'),[RRH('00 01','A','00 00 0e 10','00 04','TTL 3600, 4 bytes'),['Address','c0 00 02 0a','192.0.2.10','']])},
  {from:0,to:2,ph:1,proto:'TCP',title:'51002 → 443 [SYN]',stack:['IPv4','TCP'],w:{l3:'06'},say:'A normal TCP handshake, to port 443 instead of 80.',
   f:tcp443(tcp(true,'3a 1f 9c 00','client ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS))},
  {from:2,to:0,ph:1,proto:'TCP',title:'443 → 51002 [SYN, ACK]',stack:['IPv4','TCP'],w:{l3:'06'},say:'The server accepts.',
   f:tcp443(tcp(false,'8e 44 d2 10','server ISN','3a 1f 9c 01','client ISN + 1','a0 12','40-byte header, SYN + ACK','',TCP_SYN_OPTS))},
  {from:0,to:2,ph:1,proto:'TCP',title:'51002 → 443 [ACK]',stack:['IPv4','TCP'],w:{l3:'06'},say:'Connected. Nothing is encrypted yet.',
   f:tcp443(tcp(true,'3a 1f 9c 01','client ISN + 1','8e 44 d2 11','server ISN + 1','80 10','32-byte header, ACK','',TCP_OPTS))},
  {from:0,to:2,ph:2,title:'Client Hello (SNI=example.com)',stack:['TCP 443','TLS record','Handshake'],say:T[0].say,f:T[0].f.slice()},
  {from:2,to:0,ph:2,title:'Server Hello + encrypted handshake',stack:['TCP 443','TLS record','Handshake'],
   say:'Two records in one flight. The first, ServerHello, is the last cleartext message. The second holds the certificate, the proof of key ownership and Finished, all encrypted.',f:T[1].f.concat(T[2].f)},
  {from:0,to:2,ph:2,title:'Finished (encrypted)',stack:['TCP 443','TLS record','Encrypted handshake'],say:T[3].say,f:T[3].f.slice()},
  {from:0,to:2,ph:3,title:'Application Data (HTTP request)',stack:['TCP 443','TLS record','HTTP'],
   say:'The request rides in the same flight as Finished. Compare with the HTTP lesson: the same GET, now unreadable on the wire.',f:T[4].f.slice()},
  {from:2,to:0,ph:3,title:'New Session Ticket (encrypted)',stack:['TCP 443','TLS record','Encrypted handshake'],
   say:'After the handshake the server hands over a ticket for quick reconnection.',f:NST.slice()},
  {from:2,to:0,ph:3,title:'Application Data (HTTP response)',stack:['TCP 443','TLS record','HTTP'],
   say:'The page comes back encrypted. An observer has seen the DNS name, the server address, the SNI and the sizes and timing of the records, and nothing else. The browser shows the padlock.',f:HTTPS_RESP}],
  quiz:[
  {q:'In an HTTPS page load, which of these is sent before any encryption exists?',a:['The DNS query and the TCP handshake','The HTTP request line','The server’s certificate (TLS 1.3)','The session ticket'],why:'Encryption starts partway through the TLS handshake. DNS and TCP setup are in the clear.'},
  {q:'What stops a forged DNS answer from sending an HTTPS visitor to a fake site unnoticed?',a:['The fake server cannot present a valid certificate for the name','DNS is encrypted by HTTPS','The TCP handshake fails','The browser checks the IP address against a list'],why:'Certificate validation ties the connection to the name, whatever address DNS returned.'}]});
 OV.https=['HTTP Secure','Application (Layer 7), HTTP over TLS','443','TCP','HTTP inside TLS records','RFC 9110, RFC 8446',[6,7]];
 WRAP.https={l4:'tcp',port:443}; ADDR.https=[PCI,RES,WEB];

 // TLS 1.3: tickets and a clean close
 T.push({from:1,to:0,title:'New Session Ticket',stack:['TCP 443','TLS record','Encrypted handshake'],say:'After the handshake, the server issues a ticket so the next connection can skip most of it.',f:NST.slice()},
        {from:1,to:0,title:'HTTP response',stack:['TCP 443','TLS record','HTTP'],say:'The response, in its own encrypted record. Each record carries its own authentication tag.',f:HTTPS_RESP.slice()},
        {from:0,to:1,title:'close_notify',stack:['TCP 443','TLS record','Alert'],say:'TLS ends with an authenticated goodbye before TCP closes.',f:CLOSE});

 // SSH: server banner, a session channel, and a keystroke
 ins('ssh',1,[{from:1,to:0,title:'Version string',stack:['TCP 22','SSH identification'],say:'The server announces its version too. Both strings are later hashed into the signed exchange, so neither can be altered.',
  f:[['Protocol','s:SSH-2.0-','SSH-2.0-',''],['Software','s:OpenSSH_9.6','OpenSSH_9.6','An outdated version here tells an attacker exactly which vulnerabilities to try.'],['Line ending','0d 0a','CR LF','']]}]);
 BY0('ssh').steps.push(
  {from:0,to:1,title:'Open a session channel',stack:['TCP 22','SSH binary packet','Encrypted'],say:'One SSH connection can carry many channels: shells, file transfers, forwarded ports. The client opens one for a shell.',
   f:[['Packet length','00 00 00 20','32 bytes','','e'],['Padding length','07','7 bytes','','e'],['Message','5a','90 = SSH_MSG_CHANNEL_OPEN','','e'],
    ['Channel type','00 00 00 07 73 65 73 73 69 6f 6e','session','Port forwarding uses other types, such as direct-tcpip. Forwarding can tunnel traffic past a firewall, which is why some servers disable it.','e'],
    ['Sender channel, window, max packet','00 00 00 00 00 20 00 00 00 00 80 00','channel 0, 2 MB window, 32 KB packets','','e'],
    ['Padding','00 00 +5','7 bytes','','e'],['Poly1305 tag','1d 87 c2 6e +12','16 bytes','']]},
  {from:0,to:1,title:'One keystroke',stack:['TCP 22','SSH binary packet','Encrypted'],say:'The user types “l”. Every key press in an interactive session is its own encrypted packet, echoed back by the server in another.',
   f:[['Packet length','00 00 00 10','16 bytes','','e'],['Padding length','05','5 bytes','','e'],['Message','5e','94 = SSH_MSG_CHANNEL_DATA','','e'],
    ['Recipient channel','00 00 00 00','channel 0','','e'],
    ['Data','00 00 00 01 6c','“l”','The content is hidden, but packet sizes and the gaps between keystrokes are not. Research has shown that typing rhythm can leak information, and modern OpenSSH adds decoy packets to blur it.','e'],
    ['Padding','00 00 +3','5 bytes','','e'],['Poly1305 tag','94 e2 0b 58 +12','16 bytes','']]});

 // WireGuard: out to the web and back
 var wg=BY0('wg'); wg.nodes=['Laptop','VPN server','Web server']; wg.icons=['laptop','server','server']; ADDR.wg.push(WEB);
 wg.intro='<strong>WireGuard</strong> has four message types, one fixed cipher set, and a one-round-trip handshake built on the Noise IK pattern. Each side is configured once with its own private key and the other’s public key; there are no user names or passwords.';
 fld(wg.steps[2],'Inner IP header')[2]='10.8.0.2 → 192.0.2.10, ICMP';
 ins('wg',3,[
  {from:1,to:2,proto:'ICMP',title:'Out to the web',stack:['IPv4','ICMP'],w:{l3:'01',src:'cb 00 71 07',dst:WEB},
   say:'The VPN server decrypts the packet, rewrites the source to its own public address, and forwards it. Past the server the traffic is no more protected than usual. The web server sees the VPN’s address, not the laptop’s.',f:ICMP},
  {from:2,to:1,proto:'ICMP',title:'Reply to the VPN server',stack:['IPv4','ICMP'],w:{l3:'01',src:WEB,dst:'cb 00 71 07'},
   say:'The reply returns to the VPN server.',f:ICMP_R},
  {from:1,to:0,title:'The way back',stack:['UDP 51820','WireGuard','Inner IP'],
   say:'The server seals the reply for the laptop. On the laptop’s own network, an observer sees only UDP packets to one address.',
   f:[wgHead('04','4 = Transport Data'),['Receiver index','a7 3f 00 1c','A’s session handle',''],['Counter','00 00 00 00 00 00 00 00','0',''],
    ['Inner IP header','45 00 00 54 1c 47 40 00 3f 01 +10','192.0.2.10 → 10.8.0.2, ICMP','','e'],['Inner payload','00 00 45 c1 00 02 00 01 +56','ICMP echo reply','','e'],['Padding','00 +11','12 zero bytes','WireGuard pads the inner packet to a multiple of 16 bytes before encrypting, so its exact length is hidden: 84 bytes become 96.','e'],['Poly1305 tag','b3 08 d5 6a +12','16 bytes','']]}]);
 wg.steps[wg.steps.length-1].say+=' Every two minutes or so the peers run a fresh handshake, so a stolen session key is useful only briefly.';

 // IPsec: NAT detection, and a reply
 var ips=BY0('ipsec');
 [0,1].forEach(function(k){var s=ips.steps[k],n=fld(s,'Nonce payload header'),l=fld(s,'Length');
  n[1]='29 00 00 24';n[2]='next = Notify (41), 36 bytes';l[1]='00 00 00 c8';l[2]='200 bytes';
  s.f.push(['Notify: NAT_DETECTION_SOURCE_IP','29 00 00 1c 00 00 40 04 +20','hash of the SPIs, source address and port','Each side hashes the addresses it believes it is using. If the receiver computes a different hash, a NAT device changed the packet on the way. Both sides then move to UDP port 4500 and wrap ESP in UDP, because NAT cannot track ESP, which has no ports.'],
           ['Notify: NAT_DETECTION_DESTINATION_IP','00 00 00 1c 00 00 40 05 +20','hash of the SPIs, destination address and port','']);});
 ips.steps.push({from:1,to:0,title:'ESP reply',stack:['IPv4, protocol 50','ESP (tunnel mode)'],w:{l3:'32'},
  say:'The answer comes back under the other direction’s SA, with its own SPI and keys. Compared with WireGuard, IPsec offers more choices (algorithms, certificates, EAP logins) at the cost of more to configure and more to get wrong.',
  f:[['SPI','8b 3f 6a 11','the reverse direction’s SA',''],['Sequence number','00 00 00 01','1',''],['IV','00 00 00 00 00 00 00 01','8 bytes',''],
   ['Inner IP header','45 00 00 54 91 0a 40 00 40 01 +10','10.2.0.9 → 10.1.0.5, ICMP','','e'],['Inner payload','00 00 ff 4b 00 01 00 01 +56','ICMP echo reply','','e'],
   ['ESP trailer','01 02 02 04','2 bytes padding, next header 4 (IPv4)','','e'],['ICV','2a d5 08 b1 +12','16-byte AES-GCM tag','']]});

 // DNSSEC: up to the root
 var ds=BY0('dnssec'); ds.nodes.push('Root NS'); ds.icons.push('server'); ADDR.dnssec.push('c6 29 00 04');
 var comQ=function(type,txt){return [['Query name','03 63 6f 6d 00','com.',''],['Query type',type,txt,''],['Query class','00 01','IN','']];};
 ins('dnssec',ds.steps.length-1,[
  {from:1,to:4,title:'Query: DS for com at the root',stack:['UDP 53','DNS'],say:'The same question, one level up: who vouches for .com’s key?',
   f:dnsHdr('2f 90','00 00','standard query','','00','01').concat(comQ('00 2b','DS (43)'),[OPT])},
  {from:4,to:1,title:'Answer: DS for com',stack:['UDP 53','DNS'],
   say:'The root vouches for .com, signed with the root’s own key. There is nobody above the root to ask, so the chain ends at the root key that ships inside every validating resolver: the trust anchor.',
   f:dnsHdr('2f 90','84 00','response, authoritative','','02','01').concat(comQ('00 2b','DS'),[
    RRH('00 2b','DS','00 01 51 80','00 24','TTL 86400, 36 bytes'),['Key tag','4a 5c','19036 (illustrative)',''],['Algorithm','0d','13 = ECDSA P-256',''],['Digest type','02','SHA-256',''],
    ['Digest','e2 d3 c9 16 f6 +27','32-byte hash of .com’s key',''],
    ['RRSIG over DS','c0 0c 00 2e 00 01 +281','signed by the root zone: algorithm 8 (RSA/SHA-256), 256-byte signature','The root zone still signs with RSA, so this signature is four times the size of the ECDSA ones below it. The root key is the single point everything rests on. It is kept in hardware modules and changed in a public ceremony.'],OPT])}]);

 // DNS over HTTPS: the connection to the resolver
 ins('doh',1,[{from:0,to:1,proto:'TLSv1.3',title:'TLS connection to the resolver',stack:['TCP 443','TLS record','Handshake'],
  say:'First the browser opens an ordinary HTTPS connection to the resolver. This is the one name an observer still sees.',
  f:[['Record + handshake headers','16 03 01 00 ac 01 00 00 a8','ClientHello, 168 bytes',''],['Version, random, session ID, cipher suites','03 03 8f 2c +73','77 bytes',''],
   ['Extensions length','00 59','89 bytes',''],['SNI extension header','00 00 00 10 00 0e 00 00 0b','host name of 11 bytes',''],
   ['SNI host name','s:dns.example','dns.example','Visible. An observer learns you use this resolver, and can block it, but not what you ask it.'],
   ['Other extensions','00 0a 00 04 +65','groups, signature algorithms, versions, key share','']]}]);

 // WPA3: the beacon that asks for SAE, association, and a protected deauthentication
 var RSN3=['RSN element','30 14 01 00 00 0f ac 04 01 00 00 0f ac 04 01 00 00 0f ac 08 c0 00','CCMP, AKM 8 (SAE), management frame protection required','AKM suite 8 is what tells clients to use SAE. The last two bytes set “MFP required”.'];
 ins('wpa3',0,[{from:1,to:0,title:'Beacon',stack:['802.11 management','Beacon'],say:'The access point advertises that it requires SAE and protected management frames.',
  f:mgmt('80 00','Management / Beacon','',BC,RTM,RTM).concat([['Timestamp','80 d1 f0 08 00 00 00 00','microseconds since the AP started',''],['Beacon interval','64 00','100 time units',''],['Capabilities','11 04','ESS, Privacy',''],SSID,RATES,RSN3])}]);
 ins('wpa3',5,[
  {from:0,to:1,title:'Association request',stack:['802.11 management','Association request'],say:'With SAE complete, the laptop associates, repeating the security settings it chose.',
   f:mgmt('00 00','Management / Association request','',RTM,PCM,RTM).concat([['Capabilities','11 04','ESS, Privacy',''],['Listen interval','0a 00','10 beacons',''],SSID,RATES,RSN3])},
  {from:1,to:0,title:'Association response',stack:['802.11 management','Association response'],say:'Accepted. The 4-way handshake follows, exactly as in WPA2 but starting from the SAE key.',
   f:mgmt('10 00','Management / Association response','',PCM,RTM,RTM).concat([['Capabilities','11 04','ESS, Privacy',''],['Status','00 00','success',''],['Association ID','01 c0','1',''],RATES])}]);
 BY0('wpa3').steps.push({from:1,to:0,title:'Protected deauthentication',stack:['802.11 management','Deauthentication (protected)'],
  say:'Later, the access point disconnects the laptop. Under WPA3 this frame is encrypted and authenticated like data. Compare with the forged deauthentication in the Evil twin lesson.',
  f:mgmt('c0 40','Management / Deauthentication, Protected flag set','The 0x40 in the second byte marks the frame body as encrypted.',PCM,RTM,RTM).concat([
   ['CCMP header','01 00 00 20 00 00 00 00','packet number 1',''],['Reason code','03 00','3 = station is leaving','','e'],
   ['MIC','5e 77 0c a1 d2 49 b3 16','8 bytes','A deauthentication forged by an attacker has no valid MIC and is dropped, so the classic “kick them off and catch the reconnect” attack stops working.']])});

 // 802.1X: the TLS tunnel inside EAP
 ins('dot1x',5,[
  {from:0,to:1,title:'EAP-Response: TLS ClientHello',stack:['Ethernet','EAPOL','EAP-PEAP','TLS'],say:'The device starts a TLS handshake, but carried inside EAP messages instead of TCP. The switch relays each one to the RADIUS server and back.',
   f:[['Destination MAC','01 80 c2 00 00 03','PAE group address',''],['Source MAC',PCM,m(PCM),''],['EtherType','88 8e','EAP over LAN',''],
    ['EAPOL header','02 00 00 b7','EAP packet, 183 bytes',''],['EAP header','02 02 00 b7 19 00','Response, id 2, type 25 (PEAP)',''],
    ['TLS ClientHello','16 03 01 00 ac 01 00 00 a8 +168','a normal ClientHello','The same handshake as the TLS lesson, with a different carrier.']]},
  {from:2,to:1,title:'Access-Challenge: server certificate',stack:['UDP 1812','RADIUS','EAP-PEAP','TLS'],w:{l4:'udp',port:1812,eph:49152,lan:true},
   say:'The RADIUS server proves its identity with a certificate. This is the step that protects the user, and the one most often misconfigured.',
   f:[['Code','0b','Access-Challenge',''],['Identifier','2b','43',''],['Length','04 24','1060 bytes',''],['Response authenticator','71 0c e3 5a +12','16 bytes',''],
    ['EAP-Message (4 attributes)','4f ff 01 03 03 ec 19 c0 +1004','EAP-Request, PEAP: ServerHello and certificate','An attribute holds at most 253 bytes, so the certificate is split across several. If the device does not check this certificate and its name, it will happily run the rest of the login with an attacker’s server and hand over a crackable password hash.'],
    ['State','18 0a 7e 51 0c a4 +4','session handle',''],['Message-Authenticator','50 12 6a 93 1f +13','HMAC-MD5','']]},
  {from:0,to:1,title:'EAP-Response: login inside the tunnel',stack:['Ethernet','EAPOL','EAP-PEAP','TLS'],say:'With the tunnel up, the actual login runs inside it. The switch, and anyone tapping the link, sees only ciphertext.',
   f:[['Destination MAC','01 80 c2 00 00 03','PAE group address',''],['Source MAC',PCM,m(PCM),''],['EtherType','88 8e','EAP over LAN',''],
    ['EAPOL header','02 00 00 59','EAP packet, 89 bytes',''],['EAP header','02 05 00 59 19 00','Response, id 5, type 25 (PEAP)',''],
    ['TLS record header','17 03 03 00 4e','Application Data, 78 bytes',''],
    ['Inner EAP: MSCHAPv2 response','1a 02 +59','user alice, challenge response','The real user name and the password proof. With EAP-TLS this would be a client certificate instead, with no password at all.','e'],
    ['Inner content type','17','23 = Application Data','','e'],['AEAD tag','c3 68 0b f5 +12','16 bytes','']]}]);
 var acc=BY0('dot1x').steps; acc[acc.length-1].say+=' On Wi-Fi the access point would now run the 4-way handshake using the key from Access-Accept, so every user ends up with their own encryption keys and can be removed individually.';
 GROUPS[4].ids.unshift('https');
})();
