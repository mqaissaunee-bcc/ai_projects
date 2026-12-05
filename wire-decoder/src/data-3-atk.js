var TWIN='02 1a 11 f0 0d 66', EVIL_IP='c6 33 64 42';
function mgmt(fc,fcTxt,fcWhy,da,sa,bss,saWhy,saFlag){var r=[
  ['Frame control',fc,fcTxt,fcWhy||''],
  ['Duration','00 00','0',''],
  ['Destination MAC',da,da===BC?'broadcast':m(da),''],
  ['Source MAC',sa,m(sa),saWhy||''],
  ['BSSID',bss,m(bss),''],
  ['Sequence control','20 00','seq 2','']];
  if(saFlag)r[3].push(saFlag); return r;}
var SSID=['SSID element','00 0a 43 61 6d 70 75 73 57 69 46 69','CampusWiFi','The network name. Anyone can broadcast any name.'];
var RATES=['Supported rates','01 08 82 84 8b 96 0c 12 18 24','1 to 18 Mb/s',''];

P.push(
{id:'arpspoof',name:'ARP spoofing',evil:1,nodes:['Victim PC','Attacker','Router'],icons:['pc','attacker','router'],
 goals:['Explain how two forged ARP replies put an attacker in the middle.','Spot the forged field in a spoofed ARP reply.','Name the switch feature that prevents it.'],
 intro:'<strong>ARP spoofing</strong> turns a neighbour on the LAN into an invisible relay. The attacker lies to the victim about the router, and to the router about the victim.',
 steps:[
 {from:1,to:0,bad:true,title:'Forged reply to the victim',stack:['Ethernet','ARP'],
  say:'Nobody asked, but the attacker tells the victim: “192.168.1.1 is at my MAC address.” The victim updates its cache.',
  f:eth(PCM,BADM,'08 06').concat(arp('00 02',BADM,RTI,PCM,PCI,'The lie. This is the attacker’s MAC paired with the router’s IP. ARP has no way to check it.','x'))},
 {from:1,to:2,bad:true,title:'Forged reply to the router',stack:['Ethernet','ARP'],
  say:'The attacker tells the router the mirror-image lie: “192.168.1.50 is at my MAC.” Now both directions flow through the attacker.',
  f:eth(RTM,BADM,'08 06').concat(arp('00 02',BADM,PCI,RTM,RTI,'The attacker’s MAC paired with the victim’s IP.','x'))},
 {from:0,to:1,title:'Victim sends traffic',stack:['Ethernet','IPv4','ICMP'],
  say:'The victim sends a packet to the internet. The IP header is correct, but the frame is addressed to the attacker.',
  f:eth(BADM,PCM,'08 00','The victim believes this is the router. The switch delivers the frame to the attacker’s port.').concat(ip4('00 54','01',PCI,WEB),ICMP)},
 {from:1,to:2,bad:true,title:'Attacker relays it',stack:['Ethernet','IPv4','ICMP'],
  say:'The attacker reads or alters the packet, then forwards it so nothing appears broken. Unencrypted traffic is fully exposed.',
  f:eth(RTM,BADM,'08 00','','The only trace: the frame arrives from the attacker’s MAC rather than the victim’s.').concat(ip4('00 54','01',PCI,WEB,'Unchanged, so replies come back the same way.'),ICMP)},
 {from:2,to:1,title:'Return traffic',stack:['Ethernet','IPv4','ICMP'],
  say:'The reply takes the poisoned path too. Defenses: Dynamic ARP Inspection on the switch, which checks ARP against the DHCP snooping table, and end-to-end encryption, which makes the intercepted traffic unreadable.',
  f:eth(BADM,RTM,'08 00','The router’s cache is poisoned as well.').concat(ip4('00 54','01',WEB,PCI),[
   ['ICMP type, code','00 00','echo reply',''],
   ['ICMP checksum','ff 4b','illustrative',''],
   ['Identifier, sequence','00 01 00 01','id 1, seq 1',''],
   ['Data','61 62 63 64 +52','56 bytes','']])}],
 quiz:[
 {q:'In an ARP spoofing attack, what does the attacker forge?',a:['The sender MAC paired with someone else’s IP','The destination IP address','The TCP sequence number','The DNS transaction ID'],why:'The attacker claims the router’s (or victim’s) IP belongs to the attacker’s MAC.'},
 {q:'Which control stops ARP spoofing at the switch?',a:['Dynamic ARP Inspection','Port security alone','A longer DHCP lease','Disabling ICMP'],why:'DAI validates ARP packets against trusted IP-to-MAC bindings and drops mismatches.'}]},

{id:'dnspoison',name:'DNS cache poisoning',evil:1,nodes:['Resolver','Attacker','Zone NS'],icons:['server','attacker','server'],
 goals:['List what an off-path attacker must guess to forge a DNS response.','Explain how the Kaminsky technique poisons a whole zone.','Match each defense to the part of the attack it defeats.'],
 intro:'<strong>Cache poisoning</strong> races a forged answer against the real one. If the resolver accepts the forgery, every user of that resolver is redirected until the record expires.',
 steps:[
 {from:1,to:0,bad:true,title:'Trigger a lookup',stack:['UDP 53','DNS'],
  say:'The attacker asks the resolver for a name that cannot be cached, forcing it to query the authoritative server right now.',
  f:dnsHdr('02 9a','01 00','standard query, RD = 1','','00','00').concat([
   ['Query name','09 72 61 6e 64 6f 6d 31 32 33 07 65 78 61 6d 70 6c 65 03 63 6f 6d 00','random123.example.com.','A fresh random label each attempt means the attacker can try again immediately instead of waiting for a TTL to expire.'],
   ['Query type + class','00 01 00 01','A, IN','']])},
 {from:0,to:2,title:'Resolver asks the real server',stack:['IPv4','UDP','DNS'],
  say:'The resolver sends its query. The attacker cannot see this packet, so it does not know the source port or transaction ID.',
  f:udp('c3 5f','00 35','00 2f','50015: random per query. Before 2008 many resolvers used a fixed port, leaving only the 16-bit ID to guess.','53').concat(
   dnsHdr('6e 12','00 00','standard query','','00','00'),[
   ['Query name','09 72 61 6e 64 6f 6d 31 32 33 07 65 78 61 6d 70 6c 65 03 63 6f 6d 00','random123.example.com.',''],
   ['Query type + class','00 01 00 01','A, IN','']])},
 {from:1,to:0,bad:true,title:'Flood of forged answers',stack:['IPv4','UDP','DNS'],
  say:'The attacker fires thousands of fake responses, each guessing a different port and ID, with the source address spoofed to look like the real name server.',
  f:ip4('00 65','11','c0 00 02 35','cb 00 71 35','Spoofed: this is the real name server’s address. UDP has no handshake, so nothing verifies it.').concat(
   udp('00 35','c3 5f','00 51','53','A guess. Must match the resolver’s source port.'),[
   ['Transaction ID','6e 12','0x6e12','A guess. One in 65,536, multiplied by the number of possible ports.','x'],
   ['Flags','84 00','response, authoritative',''],
   ['Counts','00 01 00 00 00 01 00 01','1 question, 0 answers, 1 authority, 1 additional',''],
   ['Question','09 72 61 6e 64 6f 6d 31 32 33 07 65 78 61 6d 70 6c 65 03 63 6f 6d 00 00 01 00 01','random123.example.com. A',''],
   ['Authority: NS record','c0 16 00 02 00 01 00 01 51 80 00 06 03 6e 73 31 c0 16','example.com NS ns1.example.com','The Kaminsky twist: rather than forging one address, forge the delegation for the whole zone.','x'],
   ['Additional: glue header','c0 33 00 01 00 01 00 01 51 80 00 04','ns1.example.com A, TTL 86400',''],
   ['Glue address',EVIL_IP,'198.51.100.66 (the attacker)','If accepted, the resolver sends every future example.com query to the attacker for a day.','x']])},
 {from:2,to:0,title:'Real answer arrives late',stack:['IPv4','UDP','DNS'],
  say:'If a forgery matched first, the genuine reply is discarded as a duplicate. Defenses: random source ports and IDs make guessing impractical, and DNSSEC makes it pointless, because the forged records carry no valid signature.',
  f:udp('00 35','c3 5f','00 2f').concat([
   ['Transaction ID','6e 12','0x6e12',''],
   ['Flags','84 03','response, authoritative, NXDOMAIN','The honest answer: no such name.'],
   ['Counts','00 01 00 00 00 00 00 00','1 question',''],
   ['Question','09 72 61 6e 64 6f 6d 31 32 33 07 65 78 61 6d 70 6c 65 03 63 6f 6d 00 00 01 00 01','random123.example.com. A','']])}],
 quiz:[
 {q:'What must an off-path attacker guess to forge a DNS response?',a:['The transaction ID and the resolver’s source port','The server’s private key','The TTL of the record','The victim’s MAC address'],why:'Together they give about 32 bits of unpredictability when both are random.'},
 {q:'Why does DNSSEC defeat cache poisoning?',a:['Forged records fail signature validation','It encrypts the query','It hides the resolver’s IP address','It uses TCP instead of UDP'],why:'Winning the race no longer helps, because the attacker cannot produce a valid RRSIG.'}]},

{id:'downgrade',name:'TLS downgrade',evil:1,nodes:['Browser','Attacker','Web server'],icons:['pc','attacker','server'],
 goals:['Show which ClientHello fields an on-path attacker edits to force an older version.','Explain how the TLS 1.3 downgrade sentinel exposes the tampering.','Name two historical attacks that relied on downgrade.'],
 intro:'A <strong>downgrade attack</strong> does not break strong cryptography. It tricks both ends into choosing weak cryptography. TLS 1.3 was built to make the trick detectable.',
 steps:[
 {from:0,to:1,title:'Honest ClientHello',stack:['TCP 443','TLS record','Handshake'],
  say:'The browser offers TLS 1.3 and 1.2. The attacker, sitting on the path, intercepts it.',
  f:[['Record + handshake headers','16 03 01 00 b2 01 00 00 ae','ClientHello, 174 bytes',''],
   ['Legacy version','03 03','TLS 1.2',''],
   ['Random + session ID','8f 2c 51 0a +61','65 bytes',''],
   ['Cipher suites','00 0a 13 01 13 02 13 03 c0 2f c0 30','three TLS 1.3 suites, two TLS 1.2 ECDHE suites',''],
   ['Compression','01 00','null',''],
   ['Extensions length','00 5b','91 bytes',''],
   ['SNI, groups, signature algorithms','00 00 00 10 +36','example.com, x25519',''],
   ['Ext: supported_versions','00 2b 00 05 04 03 04 03 03','TLS 1.3, TLS 1.2','The real version offer.'],
   ['Ext: key_share','00 33 00 26 +38','x25519 public key','']]},
 {from:1,to:2,bad:true,title:'Tampered ClientHello',stack:['TCP 443','TLS record','Handshake'],
  say:'The attacker rewrites the offer: TLS 1.3 is gone and a weak suite is the best on the list.',
  f:[['Record + handshake headers','16 03 01 00 79 01 00 00 75','ClientHello, 117 bytes','Lengths recomputed so the message still parses.'],
   ['Legacy version','03 03','TLS 1.2',''],
   ['Random + session ID','8f 2c 51 0a +61','unchanged',''],
   ['Cipher suites','00 04 00 2f 00 0a','RSA_AES_128_CBC_SHA, RSA_3DES_EDE_CBC_SHA','Static RSA with CBC and SHA-1, or 3DES. No forward secrecy and a long history of attacks.','x'],
   ['Compression','01 00','null',''],
   ['Extensions length','00 28','40 bytes','supported_versions and key_share have been deleted, so the server sees a TLS 1.2-only client.','x'],
   ['SNI, groups, signature algorithms','00 00 00 10 +36','unchanged','']]},
 {from:2,to:0,title:'ServerHello with sentinel',stack:['TCP 443','TLS record','Handshake'],
  say:'The server supports TLS 1.3 but has been asked for 1.2. It complies, and leaves a warning in the one place the attacker cannot safely change.',
  f:[['Record + handshake headers','16 03 03 00 4a 02 00 00 46','ServerHello, 70 bytes',''],
   ['Version','03 03','TLS 1.2',''],
   ['Server random (first 24 bytes)','e1 06 4d 92 +20','random',''],
   ['Downgrade sentinel','44 4f 57 4e 47 52 44 01','ASCII “DOWNGRD” + 01','A TLS 1.3 server that negotiates 1.2 must end its random with these bytes. The random is covered by the server’s signature, so an attacker who alters it breaks the handshake anyway.'],
   ['Session ID','20 51 b8 0c 77 +28','32 bytes',''],
   ['Cipher suite','00 2f','TLS_RSA_WITH_AES_128_CBC_SHA','The weak suite the attacker wanted.'],
   ['Compression','00','null','']]},
 {from:0,to:2,title:'Browser aborts',stack:['TCP 443','TLS record','Alert'],
  say:'The browser offered TLS 1.3, got 1.2, and sees the sentinel. It knows something on the path interfered and ends the connection.',
  f:[['Record header','15 03 03 00 02','Alert, 2 bytes',''],
   ['Alert level','02','fatal',''],
   ['Alert description','2f','47 = illegal_parameter','The attack fails closed: no connection rather than a weak one. Older attacks such as POODLE, FREAK and Logjam succeeded because clients and servers still accepted obsolete versions or export-grade ciphers. Disabling them is the other half of the defense.']]}],
 quiz:[
 {q:'How does a TLS 1.3 client detect a forced downgrade to TLS 1.2?',a:['A sentinel value in the last 8 bytes of the server random','The certificate has expired','The SNI does not match','The record length is wrong'],why:'The sentinel is protected by the server’s signature, so removing it breaks the handshake.'},
 {q:'What is the most reliable defense against downgrade attacks on older protocol versions?',a:['Disable the old versions and weak suites entirely','Use a longer certificate key','Rotate session IDs','Increase the TCP window'],why:'A protocol or cipher that neither side accepts cannot be negotiated.'}]},

{id:'eviltwin',name:'Evil twin',evil:1,nodes:['Laptop','Evil twin','Real AP'],icons:['laptop','attacker','ap'],
 goals:['Explain why a client cannot tell two access points with the same SSID apart.','Describe the role of a forged deauthentication frame.','Choose defenses for personal and enterprise Wi-Fi.'],
 intro:'An <strong>evil twin</strong> is a rogue access point that copies a real network’s name. Wi-Fi clients choose by name and signal strength, so the loudest twin wins.',
 steps:[
 {from:2,to:0,title:'Real beacon',stack:['802.11 management','Beacon'],
  say:'The legitimate access point advertises itself about ten times a second.',
  f:mgmt('80 00','Management / Beacon','',BC,RTM,RTM).concat([
   ['Timestamp','80 d1 f0 08 00 00 00 00','microseconds since the AP started',''],
   ['Beacon interval','64 00','100 time units (about 102 ms)',''],
   ['Capabilities','11 04','ESS, Privacy','Privacy = encryption required.'],
   SSID,RATES,
   ['Channel','03 01 06','channel 6',''],
   ['RSN element','30 14 01 00 00 0f ac 04 01 00 00 0f ac 04 01 00 00 0f ac 02 00 00','WPA2, CCMP, PSK, management frame protection off','The last two bytes are the RSN capabilities. Zero means management frames are unprotected, which the attacker is about to exploit.']])},
 {from:1,to:0,bad:true,title:'Twin beacon',stack:['802.11 management','Beacon'],
  say:'The attacker broadcasts the same name on the same channel at higher power, as an open network so that anyone can join.',
  f:mgmt('80 00','Management / Beacon','',BC,TWIN,TWIN,'A different BSSID, but users only ever see the network name.').concat([
   ['Timestamp','10 2a 03 00 00 00 00 00','recently started',''],
   ['Beacon interval','64 00','100 time units',''],
   ['Capabilities','01 04','ESS, no Privacy','Open network: no encryption.','x'],
   ['SSID element','00 0a 43 61 6d 70 75 73 57 69 46 69','CampusWiFi','Copied exactly.','x'],
   RATES,
   ['Channel','03 01 06','channel 6','']])},
 {from:1,to:0,bad:true,title:'Forged deauthentication',stack:['802.11 management','Deauthentication'],
  say:'To hurry things along, the attacker kicks the laptop off the real network by impersonating the real access point.',
  f:mgmt('c0 00','Management / Deauthentication','',PCM,RTM,RTM,'Spoofed. The attacker sends this, but writes the real access point’s address here.','x').concat([
   ['Reason code','07 00','7 = class 3 frame from non-associated station','Without management frame protection (802.11w) the laptop cannot tell this is forged and disconnects. WPA3 makes that protection mandatory.']])},
 {from:0,to:1,title:'Laptop joins the twin',stack:['802.11 management','Association request'],
  say:'The laptop looks for “CampusWiFi” again, finds the stronger signal, and associates. A device set to auto-join does this without asking.',
  f:mgmt('00 00','Management / Association request','',TWIN,PCM,TWIN).concat([
   ['Capabilities','01 04','ESS',''],
   ['Listen interval','0a 00','10 beacons',''],
   SSID,RATES])},
 {from:1,to:0,bad:true,title:'Fake login page',stack:['TCP 80','HTTP'],
  say:'Every web request now goes through the attacker, who answers with a convincing “captive portal”.',
  f:[S('Status line','HTTP/1.1 200 OK',''),
   S('Content-Type','Content-Type: text/html',''),
   ['End of headers','0d 0a','blank line',''],
   ['Body','s:<form action="/save"> Wi-Fi password: <input name="psk"> </form>','a form asking for the Wi-Fi password','Whatever the user types is sent to the attacker. Defenses: WPA3 or 802.11w so deauthentication cannot be forged; 802.1X with server certificate validation so the laptop authenticates the network; and never typing credentials into an unexpected portal.','x']]}],
 quiz:[
 {q:'Why does a forged deauthentication frame work on many WPA2 networks?',a:['Management frames are not authenticated without 802.11w','The attacker knows the pre-shared key','Beacons are encrypted','The laptop’s MAC address is random'],why:'Protected Management Frames are optional in WPA2 and mandatory in WPA3.'},
 {q:'On an enterprise (802.1X) network, what stops a laptop from handing credentials to an evil twin?',a:['Validating the RADIUS server’s certificate','Hiding the SSID','MAC address filtering','A longer password'],why:'Without certificate validation the laptop will run PEAP with any server, including the attacker’s.'}]}
);
