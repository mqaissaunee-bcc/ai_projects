// ---------- more protocols ----------
function tlsRec(inner){var n=0;inner.forEach(function(f){n+=blen(f[1]);});
  return [['TLS record header','17 03 03 '+hx(n+17,2),'Application Data, '+(n+17)+' bytes','']].concat(inner,[['Inner content type','17','23 = Application Data','','e'],['AEAD tag','5a e0 3d 87 +12','16 bytes','']]);}
function h2hdr(len,type,flags,sid,txt,why){return ['HTTP/2 frame header',hx(len,3)+' '+type+' '+flags+' '+hx(sid,4),txt,why||'','e'];}
function q1(pn,frames,noCid){return [['Header byte','41','short header (1-RTT)','']].concat(noCid?[]:[['Destination connection ID','f0 67 a5 50 2a 42 62 b5','8 bytes','']],[['Packet number',pn,String(num(pn)),noCid?'No connection ID comes before this: the browser chose a zero-length ID for packets sent to it, so the header is just one byte and the packet number.':'','e']],frames,[['AEAD tag','5a e0 3d 87 +12','16 bytes','']]);}
function vframe(d,s,tag,dwhy){var f=[['Destination MAC',d,m(d),dwhy||''],['Source MAC',s,m(s),'']];
  if(tag)f.push(['802.1Q tag: TPID','81 00','0x8100','Marks the frame as VLAN-tagged. It sits where the EtherType normally is, pushing the real one back four bytes.'],
                ['802.1Q tag: priority + VLAN ID','00 14','priority 0, VLAN 20','Twelve bits of VLAN ID allow 4094 usable VLANs. Of the other four bits, three carry priority for QoS and one marks frames that may be dropped first.']);
  return f.concat([['EtherType','08 00','IPv4',''],['Payload','45 00 00 2e +42','an IPv4 packet, 46 bytes',''],['Frame check sequence',tag?'3c 91 0e a7':'8d 2a 7c 51','CRC-32','Recalculated whenever a tag is added or removed.']]);}
var SWA='00 1b 21 aa 00 01', SWB='00 1b 21 bb 00 02';
function bpdu(src,rootPri,rootMac,cost,brMac,port,say){return [
  ['Destination MAC','01 80 c2 00 00 00','Spanning Tree group address','Switches never forward frames sent here.'],['Source MAC',src,m(src),''],
  ['Length','00 26','38 bytes','An 802.3 length, not an EtherType: values under 0x0600 are lengths.'],
  ['LLC header','42 42 03','Spanning Tree',''],
  ['Protocol ID, version, type','00 00 00 00','STP configuration BPDU',''],['Flags','00','none',''],
  ['Root bridge ID',rootPri+' '+rootMac,'priority '+num(rootPri)+', '+m(rootMac),say||'The switch this sender believes is the root. Lowest ID wins: priority first, then MAC address.'],
  ['Root path cost',cost,String(num(cost)),'How far the sender is from the root.'],
  ['Bridge ID','80 00 '+brMac,'priority 32768, '+m(brMac),'The sender itself.'],
  ['Port ID',port,'port '+parseInt(port.slice(3),16),''],
  ['Message age, max age','00 00 14 00','0 s, 20 s',''],['Hello time, forward delay','02 00 0f 00','2 s, 15 s',''],
  ['Padding','00 00 00 00 00 00 00 00','to the 46-byte minimum','']];}
function ospfHdr(type,ttxt,len,rid){return [
  ['Version','02','OSPFv2',''],['Type',type,ttxt,''],['Packet length',len,num(len)+' bytes',''],
  ['Router ID',rid,ipt(rid),'Identifies the router. Usually its highest loopback address.'],
  ['Area ID','00 00 00 00','0.0.0.0 (backbone)',''],['Checksum','f6 9a','illustrative',''],
  ['Authentication type','00 00','none','With no authentication, any device on this network that speaks OSPF can inject routes. Production networks set a cryptographic key here and make user-facing interfaces passive.'],
  ['Authentication data','00 00 00 00 00 00 00 00','unused','']];}
function ospfHello(rid,len,nbr){var f=ospfHdr('01','1 = Hello',len,rid).concat([
  ['Network mask','ff ff ff 00','255.255.255.0','Must match on both sides.'],['Hello interval','00 0a','10 seconds','Must match.'],
  ['Options, priority','02 01','E bit; priority 1',''],['Dead interval','00 00 00 28','40 seconds','Silence for this long and the neighbor is declared down. Must match.'],
  ['Designated router','00 00 00 00','none yet',''],['Backup designated router','00 00 00 00','none yet','']]);
  if(nbr)f.push(['Neighbor',nbr,ipt(nbr),'“I have heard from you.” Seeing your own ID in a neighbor’s Hello makes the relationship two-way.']);return f;}
var NATPUB='cb 00 71 05';
function natTcp(c2s,sport,dport,stxt,dtxt,flags,ftxt){var a=tcp(c2s,c2s?'3a 1f 9c 00':'8e 44 d2 10',c2s?'client ISN':'server ISN',c2s?'00 00 00 00':'3a 1f 9c 01',c2s?'0':'client ISN + 1',flags,ftxt,'',TCP_SYN_OPTS);
  a[0][1]=sport;a[0][2]=stxt;a[1][1]=dport;a[1][2]=dtxt;return a;}

P.push(
{id:'wpa2',name:'WPA2',proto:'EAPOL',nodes:['Laptop','Access point'],icons:['laptop','ap'],
 goals:['Follow the four messages of the WPA2 handshake.','Explain how one shared passphrase becomes per-session keys.','State the two weaknesses WPA3 was designed to remove.'],
 intro:'<strong>WPA2-Personal</strong> secures most home Wi-Fi. Everyone shares one passphrase; the 4-way handshake proves both sides know it and derives fresh keys for the session, without sending the passphrase.',
 steps:[
 {from:1,to:0,title:'Beacon',stack:['802.11 management','Beacon'],say:'The access point advertises WPA2 with a pre-shared key.',
  f:mgmt('80 00','Management / Beacon','',BC,RTM,RTM).concat([['Timestamp','80 d1 f0 08 00 00 00 00','microseconds since the AP started',''],['Beacon interval','64 00','100 time units',''],['Capabilities','11 04','ESS, Privacy',''],SSID,RATES,
   ['RSN element','30 14 01 00 00 0f ac 04 01 00 00 0f ac 04 01 00 00 0f ac 02 00 00','CCMP, AKM 2 (PSK), management frame protection off','AKM suite 2 means pre-shared key. Both sides compute the same master key from the passphrase and the network name, so it never changes until the passphrase does.']])},
 {from:1,to:0,title:'4-way handshake: message 1',stack:['802.11 data','LLC/SNAP 0x888E','EAPOL-Key'],say:'After association, the access point sends a random number.',
  f:eapolKey(['00 5f','95 bytes'],'00 8a','Pairwise, ACK, version 2','Version 2 selects HMAC-SHA1 and AES.','ANonce','8a 15 f3 6c','00 00 00 00','zero (not yet keyed)',['00 00','0 bytes'],[])},
 {from:0,to:1,title:'4-way handshake: message 2',stack:['802.11 data','LLC/SNAP 0x888E','EAPOL-Key'],say:'The laptop picks its own random number, derives the session keys, and proves it by adding a MIC.',
  f:eapolKey(['00 75','117 bytes'],'01 0a','Pairwise, MIC, version 2','','SNonce','d3 4a 77 b0','a9 0e 52 c6','16-byte MIC',['00 16','22 bytes'],[
   ['RSN element','30 14 01 00 00 0f ac 04 01 00 00 0f ac 04 01 00 00 0f ac 02 00 00','CCMP, AKM 2 (PSK)','Everything needed to check a passphrase guess is now on the air: both nonces, both MAC addresses, and this MIC. That is the weakness SAE removes in WPA3: with WPA2, a recorded handshake can be tested against guesses offline, so the passphrase has to be long and random.']])},
 {from:1,to:0,title:'4-way handshake: message 3',stack:['802.11 data','LLC/SNAP 0x888E','EAPOL-Key'],say:'The access point proves it knows the key too, and delivers the group key.',
  f:eapolKey(['00 97','151 bytes'],'13 ca','Pairwise, Install, ACK, MIC, Secure, Encrypted','','ANonce','8a 15 f3 6c','5c e7 31 0a','16-byte MIC',['00 38','56 bytes'],[
   ['Key data','30 14 01 00 00 0f ac 04 +48','RSN element + group key (GTK)','Because every session’s keys come from the same master key, someone who knows the passphrase and records this handshake can decrypt that user’s traffic. WPA2 has no forward secrecy.','e']])},
 {from:0,to:1,title:'4-way handshake: message 4',stack:['802.11 data','LLC/SNAP 0x888E','EAPOL-Key'],say:'The laptop confirms. Data frames are encrypted with AES-CCMP from here on.',
  f:eapolKey(['00 5f','95 bytes'],'03 0a','Pairwise, MIC, Secure','','Nonce','00 00 00 00','b0 6d 94 2f','16-byte MIC',['00 00','0 bytes'],[])}],
 quiz:[
 {q:'In WPA2-Personal, what is the pairwise master key derived from?',a:['The passphrase and the network name','A Diffie-Hellman exchange','The access point’s certificate','The two nonces'],why:'The nonces go into the session keys, but the master key is fixed by passphrase and SSID.'},
 {q:'Which two properties does WPA3’s SAE add that WPA2-Personal lacks?',a:['Resistance to offline guessing and forward secrecy','Faster roaming and longer range','Per-user passwords and certificates','Encryption of beacons and probes'],why:'SAE makes each guess require a live exchange, and gives every session an independent key.'}]},

{id:'vlan',name:'VLANs',proto:'802.1Q',nodes:['PC A','Switch 1','Switch 2','PC B'],icons:['pc','switch','switch','pc'],
 goals:['Tell an access port from a trunk port by what the frames look like.','Read an 802.1Q tag.','Explain why VLANs are a security boundary and where it can leak.'],
 intro:'A <strong>VLAN</strong> splits one physical network into separate broadcast domains. Devices never see the tags: switches add them on the links between switches and remove them again.',
 steps:[
 {from:0,to:1,title:'Untagged frame on an access port',stack:['Ethernet','Frame contents'],say:'PC A sends an ordinary frame. The switch port it is plugged into is assigned to VLAN 20, so the switch treats the frame as belonging to VLAN 20.',
  f:vframe(PCB,PCM,false,'PC B, also in VLAN 20.')},
 {from:1,to:2,title:'Tagged frame on the trunk',stack:['Ethernet','802.1Q','Frame contents'],say:'The link between the switches carries many VLANs, so the switch inserts a four-byte tag saying which one this frame belongs to.',
  f:vframe(PCB,PCM,true)},
 {from:2,to:3,title:'Untagged again',stack:['Ethernet','Frame contents'],say:'Switch 2 strips the tag and delivers the frame only to ports in VLAN 20. A device in VLAN 30 never sees it, not even a broadcast. Hardening a trunk means carrying only the VLANs that are needed, turning off automatic trunk negotiation on user ports, and not using the untagged “native” VLAN for anything.',
  f:vframe(PCB,PCM,false)}],
 quiz:[
 {q:'Where are 802.1Q tags normally present?',a:['On trunk links between switches','On every frame a PC sends','Only on broadcast frames','Only on wireless links'],why:'Access ports send and receive untagged frames. Tags live on trunks.'},
 {q:'How many bytes does an 802.1Q tag add to a frame?',a:['4','2','8','12'],why:'Two bytes of TPID (0x8100) and two of priority plus VLAN ID.'}]},

{id:'stp',name:'Spanning Tree',proto:'STP',nodes:['Switch A','Switch B'],icons:['switch','switch'],
 goals:['Explain why a loop of switches is dangerous.','Describe how switches elect a root bridge.','Name the port protections that keep users from disturbing the tree.'],
 intro:'Ethernet frames have no TTL, so a loop of switches would circulate broadcasts forever. <strong>Spanning Tree</strong> has the switches agree on one root and block redundant links until they are needed.',
 steps:[
 {from:0,to:1,title:'A claims to be root',stack:['Ethernet','LLC','STP'],say:'At start-up every switch assumes it is the root and says so.',
  f:bpdu(SWA,'80 00',SWA,'00 00 00 00',SWA,'80 01')},
 {from:1,to:0,title:'B claims to be root',stack:['Ethernet','LLC','STP'],say:'Switch B does the same. The two compare bridge IDs: same priority, so the lower MAC address wins. That is Switch A.',
  f:bpdu(SWB,'80 00',SWB,'00 00 00 00',SWB,'80 01')},
 {from:1,to:0,title:'B accepts A as root',stack:['Ethernet','LLC','STP'],say:'B stops claiming the role and reports its distance to the root. With a second cable between them, B would keep its best port forwarding and block the other.',
  f:bpdu(SWB,'80 00',SWA,'00 00 00 04',SWB,'80 01','Now names Switch A. Cost 4 is one gigabit link.')},
 {from:0,to:1,title:'Root keeps sending hellos',stack:['Ethernet','LLC','STP'],say:'The root sends a BPDU every two seconds. If they stop, the others recalculate. Because whoever has the lowest ID becomes root, a stray switch plugged into a wall jack could take over. BPDU Guard shuts down a user port that receives one of these, and Root Guard refuses a better root on ports where none should appear.',
  f:bpdu(SWA,'80 00',SWA,'00 00 00 00',SWA,'80 01')}],
 quiz:[
 {q:'How is the root bridge chosen?',a:['Lowest bridge ID: priority, then MAC address','Highest port count','First switch powered on','Fastest uplink'],why:'Administrators lower the priority on the switch they want as root, rather than leaving it to MAC addresses.'},
 {q:'What does BPDU Guard do?',a:['Disables an access port that receives a BPDU','Encrypts BPDUs','Speeds up convergence','Blocks broadcast frames'],why:'A user port should never hear Spanning Tree. If it does, a switch has been attached.'}]},

{id:'nat',name:'NAT',proto:'TCP',nodes:['PC','Router','Web server'],icons:['pc','router','server'],
 goals:['Identify which header fields NAT rewrites.','Explain how the router matches a reply to the right inside host.','Say what NAT does and does not do for security.'],
 intro:'<strong>NAT</strong> lets a whole private network share one public address. The router rewrites the source address and port on the way out and reverses it on the way back, using a table of active connections.',
 steps:[
 {from:0,to:1,title:'Before translation',stack:['IPv4','TCP'],w:{l3:'06',src:PCI,dst:WEB},say:'The PC opens a connection from its private address.',
  f:natTcp(true,'c7 3a','00 50','51002','80 (HTTP)','a0 02','40-byte header, SYN')},
 {from:1,to:2,title:'After translation',stack:['IPv4','TCP'],w:{l3:'06',src:NATPUB,dst:WEB,ttl:63},say:'The router replaces the source address with its public one and, to keep connections apart, the source port too. It records the mapping. Compare the Source IP, source port and both checksums with the previous packet.',
  f:natTcp(true,'9c 41','00 50','40001 (translated)','80 (HTTP)','a0 02','40-byte header, SYN')},
 {from:2,to:1,title:'Reply to the public address',stack:['IPv4','TCP'],w:{l3:'06',src:WEB,dst:NATPUB},say:'The server answers the only address it knows about.',
  f:natTcp(false,'00 50','9c 41','80 (HTTP)','40001','a0 12','40-byte header, SYN + ACK')},
 {from:1,to:0,title:'Translated back',stack:['IPv4','TCP'],w:{l3:'06',src:WEB,dst:PCI,ttl:63},say:'The router looks up port 40001 in its table and restores the PC’s address and port. An unsolicited packet from outside matches no entry and is dropped, which is why NAT feels like a firewall. It is not one: it does nothing about connections the inside hosts start themselves.',
  f:natTcp(false,'00 50','c7 3a','80 (HTTP)','51002','a0 12','40-byte header, SYN + ACK')}],
 quiz:[
 {q:'Which fields does port address translation change on an outbound packet?',a:['Source IP address and source port','Destination IP address and destination port','Only the TTL','The MAC addresses only'],why:'The destination is untouched. Checksums are updated to match.'},
 {q:'Why is NAT not a substitute for a firewall?',a:['It only blocks unsolicited inbound traffic as a side effect','It encrypts nothing','It slows connections','It requires IPv6'],why:'It has no policy about what inside hosts may do or which outbound connections are allowed.'}]},

{id:'ospf',name:'OSPF',proto:'OSPF',nodes:['Router A','Router B'],icons:['router','router'],
 goals:['Describe how OSPF routers discover each other.','List the Hello settings that must match.','Explain why OSPF should be authenticated.'],
 intro:'<strong>OSPF</strong> is the routing protocol inside many organizations. Routers find their neighbors with Hello packets, then share a map of every link so each can compute shortest paths.',
 steps:[
 {from:0,to:1,title:'Hello',stack:['IPv4','OSPF'],w:{l3:'59',lan:true,ttl:1,dst:'e0 00 00 05',dmac:'01 00 5e 00 00 05'},say:'Router A multicasts a Hello to 224.0.0.5, the all-OSPF-routers group. It has heard nobody yet.',
  f:ospfHello('0a 00 00 01','00 2c')},
 {from:1,to:0,title:'Hello, listing A',stack:['IPv4','OSPF'],w:{l3:'59',lan:true,ttl:1,dst:'e0 00 00 05',dmac:'01 00 5e 00 00 05'},say:'Router B’s Hello names A as a neighbor.',
  f:ospfHello('0a 00 00 02','00 30','0a 00 00 01')},
 {from:0,to:1,title:'Hello, listing B',stack:['IPv4','OSPF'],w:{l3:'59',lan:true,ttl:1,dst:'e0 00 00 05',dmac:'01 00 5e 00 00 05'},say:'A now lists B. Each has seen itself in the other’s Hello, so the relationship is two-way. A mismatch in area, mask or timers would have stopped here, which is the first thing to check when OSPF neighbors will not form.',
  f:ospfHello('0a 00 00 01','00 30','0a 00 00 02')},
 {from:0,to:1,title:'Database description',stack:['IPv4','OSPF'],w:{l3:'59',lan:true,ttl:1},say:'The routers summarize their link-state databases to each other and request whatever they are missing.',
  f:ospfHdr('02','2 = Database Description','00 34','0a 00 00 01').concat([['Interface MTU, options, flags','05 dc 02 00','MTU 1500',''],['Sequence number','00 00 1a 2b','6699',''],['LSA header','00 01 02 01 0a 00 00 01 +12','router LSA from 10.0.0.1','A 20-byte summary of one database entry.']])},
 {from:1,to:0,title:'Link state update',stack:['IPv4','OSPF'],w:{l3:'59',lan:true,ttl:1},say:'B sends the full entries A asked for. When both databases match, each router runs the shortest-path calculation and installs routes.',
  f:ospfHdr('04','4 = Link State Update','00 40','0a 00 00 02').concat([['Number of LSAs','00 00 00 01','1',''],['Router LSA','00 01 02 01 0a 00 00 02 +28','B’s links and their costs','Every router in the area ends up holding the same set of these.']])}],
 quiz:[
 {q:'Two OSPF routers on the same link never become neighbors. Which mismatch could cause it?',a:['Different hello or dead intervals','Different router IDs','Different hostnames','Different interface speeds'],why:'Area, subnet mask, timers and authentication must agree. Router IDs must differ.'},
 {q:'Why enable OSPF authentication?',a:['So only routers holding the key can join and inject routes','To compress updates','To speed up convergence','To allow more areas'],why:'Unauthenticated OSPF trusts any device that speaks it.'}]},

{id:'snmp',name:'SNMP',proto:'SNMP',nodes:['Monitoring station','Switch'],icons:['pc','switch'],
 goals:['Read an SNMP request and response.','Explain why SNMPv1 and v2c community strings are weak.','Describe what SNMPv3 adds.'],
 intro:'<strong>SNMP</strong> is how monitoring systems read counters and settings from network devices. Versions 1 and 2c protect that access with a “community string” sent in the clear. Version 3 adds real authentication and encryption.',
 steps:[
 {from:0,to:1,title:'GetRequest (v2c)',stack:['UDP 161','SNMP'],say:'The monitoring station asks the switch for its name.',
  f:[['Message','30 29','SEQUENCE, 41 bytes','SNMP uses ASN.1 BER: tag, length, value.'],['Version','02 01 01','1 = SNMPv2c',''],
   ['Community','04 06 70 75 62 6c 69 63','“public”','This is the only credential, it is readable by anyone on the path, and “public” is the well-known default. A device that also accepts a write community lets its holder change configuration.'],
   ['PDU type','a0 1c','GetRequest, 28 bytes',''],['Request ID','02 04 1a 2b 3c 4d','439041101',''],['Error status, index','02 01 00 02 01 00','0, 0',''],
   ['Variable bindings','30 0e 30 0c','one variable',''],['Object identifier','06 08 2b 06 01 02 01 01 05 00','1.3.6.1.2.1.1.5.0 (sysName.0)','Every readable value has a numeric address in a global tree.'],['Value','05 00','NULL (to be filled in)','']]},
 {from:1,to:0,title:'GetResponse',stack:['UDP 161','SNMP'],say:'The switch answers.',
  f:[['Message','30 31','SEQUENCE, 49 bytes',''],['Version','02 01 01','SNMPv2c',''],['Community','04 06 70 75 62 6c 69 63','“public”',''],
   ['PDU type','a2 24','GetResponse, 36 bytes',''],['Request ID','02 04 1a 2b 3c 4d','matches the request',''],['Error status, index','02 01 00 02 01 00','no error',''],
   ['Variable bindings','30 16 30 14','one variable',''],['Object identifier','06 08 2b 06 01 02 01 01 05 00','sysName.0',''],['Value','04 08 63 6f 72 65 2d 73 77 31','“core-sw1”','Device names, interface lists, routing tables and neighbor information are all readable this way, which makes SNMP valuable to anyone mapping a network.']]},
 {from:0,to:1,title:'GetRequest (v3)',stack:['UDP 161','SNMP'],say:'The same question with SNMPv3 in its strongest mode. A named user replaces the community string, the message is authenticated, and the request itself is encrypted.',
  f:[['Message','30 7c 02 01 03','SEQUENCE, version 3',''],['Global data','30 11 02 04 +15','message ID, size, flags: auth + priv','The flags say this message is both authenticated and encrypted.'],
   ['Security parameters','04 31 30 2f +47','engine ID, user “netops”, authentication tag, privacy salt','The user name is visible. The HMAC proves the sender knows that user’s key and that nothing was changed.'],
   ['Scoped PDU','04 31 +49','the GetRequest','Restrict SNMP to management addresses as well, whichever version is used.','e']]}],
 quiz:[
 {q:'What protects an SNMPv2c request?',a:['A community string sent in cleartext','A per-user password hash','A TLS tunnel','Nothing at all, not even a string'],why:'The community string works like a shared password, visible to anyone who can capture the packet.'},
 {q:'Which SNMPv3 security level provides both integrity and confidentiality?',a:['authPriv','noAuthNoPriv','authNoPriv','privOnly'],why:'authPriv authenticates every message and encrypts the payload.'}]},

{id:'syslog',name:'Syslog',proto:'Syslog',nodes:['Firewall','Log server'],icons:['router','server'],
 goals:['Decode the priority value into facility and severity.','Explain why logs are sent off the device.','List the limits of syslog over UDP.'],
 intro:'<strong>Syslog</strong> carries log messages from devices to a central server. Central logs are what investigators rely on, because someone who compromises a device can erase its local records but not the copies already sent.',
 steps:[
 {from:0,to:1,title:'Firewall deny event',stack:['UDP 514','Syslog'],say:'The firewall reports a blocked connection.',
  f:[['Priority','s:<134>','<134>','Facility × 8 + severity. 134 = facility 16 (local0), severity 6 (informational).'],['Version','s:1 ','1','RFC 5424 format.'],
   ['Timestamp','s:2026-11-26T01:07:02Z ','2026-11-26 01:07:02 UTC','Correlating events across devices only works if their clocks agree, which is why NTP matters.'],
   ['Host name','s:fw01 ','fw01',''],['Application','s:filter - - - ','filter',''],
   ['Message','s:denied tcp 198.51.100.66:51515 -> 192.168.1.20:445','denied tcp 198.51.100.66:51515 → 192.168.1.20:445','Free text. Each vendor words it differently, which is the job a SIEM’s parsers do.']]},
 {from:0,to:1,title:'Authentication warning',stack:['UDP 514','Syslog'],say:'A second message with a different facility and a higher severity.',
  f:[['Priority','s:<36>','<36>','36 = facility 4 (security/auth), severity 4 (warning). Lower severity numbers are more urgent: 0 is emergency.'],['Version','s:1 ','1',''],
   ['Timestamp','s:2026-11-26T01:07:09Z ','2026-11-26 01:07:09 UTC',''],['Host name','s:fw01 ','fw01',''],['Application','s:sshd - - - ','sshd',''],
   ['Message','s:Failed password for admin from 198.51.100.66','Failed password for admin from 198.51.100.66','Over UDP there is no delivery guarantee, no encryption, and no proof of who sent it: a message with a spoofed source address would be accepted. Syslog over TLS (port 6514) addresses all three.']]}],
 quiz:[
 {q:'A syslog message begins <36>. What are its facility and severity?',a:['Facility 4, severity 4','Facility 3, severity 6','Facility 36, severity 0','Facility 6, severity 3'],why:'36 ÷ 8 = 4 remainder 4.'},
 {q:'Why send logs to a central server?',a:['An intruder who alters a device cannot remove what has already been sent','To make devices faster','Because devices cannot store logs','To encrypt them'],why:'Off-device copies preserve evidence and allow correlation.'}]},

{id:'ldap',name:'LDAP',proto:'LDAP',nodes:['Application','Directory server'],icons:['pc','server'],
 goals:['Follow a bind and a search.','Read a distinguished name and a search filter.','Explain why a simple bind needs TLS.'],
 intro:'<strong>LDAP</strong> is the query language of directories such as Active Directory. Applications use it to check logins and look up users and groups.',
 steps:[
 {from:0,to:1,title:'Bind request',stack:['TCP 389','LDAP'],say:'The application identifies itself with a simple bind: a name and a password.',
  f:[['Message','30 2c 02 01 01','SEQUENCE, message ID 1',''],['Bind request','60 27 02 01 03','version 3',''],['Name length','04 18','24 bytes',''],
   ['Name','s:cn=svc,dc=example,dc=org','cn=svc,dc=example,dc=org','A distinguished name: read right to left, from the domain down to the entry.'],
   ['Simple authentication','80 08','password, 8 bytes',''],['Password','s:hunter2!','hunter2!','Sent as-is. A simple bind is only acceptable inside TLS: LDAPS on port 636, or StartTLS on 389. Directory servers can be set to refuse anything else.']]},
 {from:1,to:0,title:'Bind response',stack:['TCP 389','LDAP'],say:'Success.',
  f:[['Message','30 0c 02 01 01','message ID 1',''],['Bind response','61 07','7 bytes',''],['Result code','0a 01 00','0 = success','49 would be invalid credentials.'],['Matched DN, message','04 00 04 00','empty','']]},
 {from:0,to:1,title:'Search request',stack:['TCP 389','LDAP'],say:'The application looks up a user’s mail address.',
  f:[['Message','30 3d 02 01 02','message ID 2',''],['Search request','63 38','56 bytes',''],['Base DN','04 11 64 63 3d 65 78 61 6d 70 6c 65 2c 64 63 3d 6f 72 67','dc=example,dc=org','Where in the tree to start.'],
   ['Scope and limits','0a 01 02 0a 01 00 02 01 00 02 01 00 01 01 00','whole subtree, no limits',''],
   ['Filter','a3 0c 04 03 75 69 64 04 05 61 6c 69 63 65','(uid=alice)','If an application builds this filter from user input without escaping it, the user can change what the query means. Input must be escaped.'],
   ['Attributes','30 06 04 04 6d 61 69 6c','mail','Asking only for what is needed.']]},
 {from:1,to:0,title:'Search result entry',stack:['TCP 389','LDAP'],say:'One matching entry.',
  f:[['Message','30 4b 02 01 02','message ID 2',''],['Search result entry','64 46','70 bytes',''],['Entry name length','04 25','37 bytes',''],
   ['Entry name','s:uid=alice,ou=people,dc=example,dc=org','uid=alice,ou=people,dc=example,dc=org',''],
   ['Attribute list','30 1d 30 1b 04 04 6d 61 69 6c 31 13 04 11','mail: one value, 17 bytes',''],['Value','s:alice@example.org','alice@example.org','Any authenticated user can usually read most of a directory, so its contents should be treated as known to an intruder.']]},
 {from:1,to:0,title:'Search done',stack:['TCP 389','LDAP'],say:'No more entries.',
  f:[['Message','30 0c 02 01 02','message ID 2',''],['Search result done','65 07','7 bytes',''],['Result code','0a 01 00','0 = success',''],['Matched DN, message','04 00 04 00','empty','']]}],
 quiz:[
 {q:'What does an LDAP simple bind send?',a:['The name and password in cleartext','A Kerberos ticket','A hash of the password','A client certificate'],why:'Which is why it must run inside TLS.'},
 {q:'Which port is LDAP over TLS?',a:['636','389','88','445'],why:'389 is plain LDAP, optionally upgraded with StartTLS.'}]},

{id:'telnet',name:'Telnet',proto:'Telnet',nodes:['Admin PC','Router'],icons:['pc','router'],
 goals:['Recognize Telnet option negotiation.','Show where the login appears on the wire.','Explain why SSH replaced Telnet.'],
 intro:'<strong>Telnet</strong> gives a remote command line with no protection of any kind. It survives on old equipment, and it is the clearest demonstration of why remote administration needs encryption.',
 steps:[
 {from:1,to:0,title:'Option negotiation',stack:['TCP 23','Telnet'],say:'The router proposes terminal options. Commands start with the byte 0xFF.',
  f:[['Command','ff fd 18','IAC DO TERMINAL-TYPE','IAC (“interpret as command”) marks a command inside the data stream.'],['Command','ff fd 1f','IAC DO WINDOW-SIZE','']]},
 {from:0,to:1,title:'Options accepted',stack:['TCP 23','Telnet'],say:'The client agrees.',
  f:[['Command','ff fb 18','IAC WILL TERMINAL-TYPE',''],['Command','ff fb 1f','IAC WILL WINDOW-SIZE','']]},
 {from:1,to:0,title:'Login prompt',stack:['TCP 23','Telnet'],say:'The router asks who is there.',f:[['Text','s:Username: ','Username: ','']]},
 {from:0,to:1,title:'User name',stack:['TCP 23','Telnet'],say:'Typed characters travel as plain bytes, usually one packet per key.',f:[['Text','s:admin\r\n','admin','']]},
 {from:1,to:0,title:'Password prompt',stack:['TCP 23','Telnet'],say:'The router asks for the password.',f:[['Text','s:Password: ','Password: ','']]},
 {from:0,to:1,title:'Password',stack:['TCP 23','Telnet'],say:'The password is not shown on the user’s screen, but it is on the wire exactly as typed.',
  f:[['Text','s:hunter2\r\n','hunter2','Readable by anyone on the path, along with every command and every line of output that follows. Nothing proves the device is the real one either. Disable Telnet and use SSH; where a device supports nothing else, confine it to an isolated management network.']]}],
 quiz:[
 {q:'What does Telnet encrypt?',a:['Nothing','Only the password','Only commands','Everything after login'],why:'The whole session is cleartext.'},
 {q:'Which protocol should replace Telnet for device administration?',a:['SSH','FTP','TFTP','SNMPv1'],why:'SSH provides encryption, integrity and server authentication on port 22.'}]},

{id:'tftp',name:'TFTP',proto:'TFTP',nodes:['Switch','TFTP server'],icons:['switch','server'],
 goals:['Follow a TFTP read from request to last block.','Explain how the end of a file is signalled.','Say why TFTP needs to be confined.'],
 intro:'<strong>TFTP</strong> is file transfer reduced to the minimum: no login, no directory listing, no encryption. Network devices use it to fetch firmware and configuration, and PCs use it for network boot.',
 steps:[
 {from:0,to:1,title:'Read request',stack:['UDP 69','TFTP'],w:{l4:'udp',sp:'c7 3a',dp:'00 45'},say:'The switch asks for a file by name.',
  f:[['Opcode','00 01','1 = read request (RRQ)',''],['File name','s:startup-config','startup-config','No user name or password anywhere. Anyone who can reach the server and guess a file name can fetch it, and configuration files often contain credentials.'],['Terminator','00','',''],['Mode','s:octet','octet (binary)',''],['Terminator','00','','']]},
 {from:1,to:0,title:'Data block 1',stack:['UDP','TFTP'],w:{l4:'udp',sp:'c0 30',dp:'c7 3a'},say:'The server replies from a new port, which identifies this transfer from then on.',
  f:[['Opcode','00 03','3 = data',''],['Block number','00 01','1',''],['Data','68 6f 73 74 6e 61 6d 65 +504','512 bytes, starting “hostname”','A full block is always 512 bytes.']]},
 {from:0,to:1,title:'Acknowledge block 1',stack:['UDP','TFTP'],w:{l4:'udp',sp:'c7 3a',dp:'c0 30'},say:'Each block must be acknowledged before the next is sent. This lock-step is TFTP’s only reliability.',
  f:[['Opcode','00 04','4 = acknowledgment',''],['Block number','00 01','1','']]},
 {from:1,to:0,title:'Data block 2 (last)',stack:['UDP','TFTP'],w:{l4:'udp',sp:'c0 30',dp:'c7 3a'},say:'A block shorter than 512 bytes means the file is complete.',
  f:[['Opcode','00 03','3 = data',''],['Block number','00 02','2',''],['Data','65 6e 61 62 6c 65 20 73 +132','140 bytes','Nothing verifies the content. Keep TFTP servers on a management network, make them read-only where possible, and prefer SCP or SFTP for configuration files.']]},
 {from:0,to:1,title:'Acknowledge block 2',stack:['UDP','TFTP'],w:{l4:'udp',sp:'c7 3a',dp:'c0 30'},say:'Transfer complete.',
  f:[['Opcode','00 04','4 = acknowledgment',''],['Block number','00 02','2','']]}],
 quiz:[
 {q:'How does a TFTP receiver know the file has ended?',a:['It receives a data block shorter than 512 bytes','The server sends an end-of-file opcode','The TCP connection closes','A length header says so'],why:'A file that is an exact multiple of 512 bytes ends with an empty block.'},
 {q:'What authentication does TFTP provide?',a:['None','A user name and password','A community string','A certificate'],why:'Access control has to come from the network around it.'}]},

{id:'rdp',name:'RDP',proto:'RDP',nodes:['Admin PC','Windows server'],icons:['pc','server'],
 goals:['Read the RDP connection request and the negotiated security protocol.','Explain what Network Level Authentication changes.','List sensible controls for remote desktop.'],
 intro:'<strong>RDP</strong> is Windows remote desktop. The first two packets decide how the session will be secured; with Network Level Authentication the user must prove who they are before the server builds a desktop session at all.',
 steps:[
 {from:0,to:1,title:'Connection request',stack:['TCP 3389','TPKT','X.224','RDP negotiation'],say:'The client says which security protocols it can use.',
  f:[['TPKT header','03 00 00 2b','version 3, 43 bytes','A small framing layer inherited from older standards.'],['X.224 connection request','26 e0 00 00 00 00 00','length 38, type CR',''],
   ['Routing cookie','s:Cookie: mstshash=alice\r\n','Cookie: mstshash=alice','A user name hint for load balancers, in cleartext.'],
   ['Negotiation request','01 00 08 00 03 00 00 00','requested protocols: TLS and CredSSP','CredSSP is what provides Network Level Authentication.']]},
 {from:1,to:0,title:'Connection confirm',stack:['TCP 3389','TPKT','X.224','RDP negotiation'],say:'The server chooses.',
  f:[['TPKT header','03 00 00 13','version 3, 19 bytes',''],['X.224 connection confirm','0e d0 00 00 12 34 00','length 14, type CC',''],
   ['Negotiation response','02 1f 08 00 02 00 00 00','selected protocol: CredSSP (NLA)','A server that answers with 0 here is using legacy RDP security, with no server authentication worth the name. Requiring NLA removes that option.']]},
 {from:0,to:1,title:'TLS handshake',proto:'TLSv1.3',stack:['TCP 3389','TLS record','Handshake'],say:'Everything from here runs inside TLS. If the server’s certificate is self-signed, the client shows a warning that users learn to click through, so issuing proper certificates matters.',
  f:[['Record header','16 03 01 00 ac','Handshake, 172 bytes',''],['ClientHello','01 00 00 a8 03 03 +166','TLS ClientHello','']]},
 {from:0,to:1,title:'Network Level Authentication',stack:['TCP 3389','TLS record','CredSSP'],say:'Inside the tunnel, the user authenticates with Kerberos or NTLM before any desktop is created.',
  f:tlsRec([['CredSSP request','30 82 01 02 a0 03 02 01 06 +253','version 6, authentication token','Authenticating first means an unauthenticated visitor never reaches the login screen or the code behind it. Even so, remote desktop should not face the internet directly: put it behind a VPN or gateway and require multi-factor authentication.','e']])},
 {from:1,to:0,title:'Session data',stack:['TCP 3389','TLS record','RDP'],say:'Screen updates flow to the client; keyboard and mouse flow back.',
  f:tlsRec([['Graphics update','00 84 08 +130','compressed screen region','','e']])}],
 quiz:[
 {q:'What does Network Level Authentication require?',a:['The user authenticates before a desktop session is created','A hardware token','A separate VPN','SMB signing'],why:'It moves authentication ahead of session setup, shrinking what an unauthenticated visitor can reach.'},
 {q:'Which is the better way to offer remote desktop to staff at home?',a:['Through a VPN or gateway with multi-factor authentication','Open port 3389 on the firewall','Move RDP to a different port','Use a longer host name'],why:'Changing the port only delays discovery. A gateway with strong authentication limits exposure.'}]},

{id:'http2',name:'HTTP/2',proto:'HTTP2',nodes:['Browser','Web server'],icons:['pc','server'],
 goals:['Explain what a stream is and why multiplexing helps.','Read an HTTP/2 frame header.','Describe how header compression works at a high level.'],
 intro:'<strong>HTTP/2</strong> keeps HTTP’s meaning and changes its shape: binary frames instead of text, many requests interleaved on one connection, and compressed headers. Browsers only use it inside TLS, so every frame here is encrypted on the wire.',
 steps:[
 {from:0,to:1,title:'Preface + SETTINGS',stack:['TCP 443','TLS record','HTTP/2'],say:'Right after the TLS handshake, the browser sends a fixed string and its settings.',
  f:tlsRec([['Connection preface','s:PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n','PRI * HTTP/2.0 … SM','A deliberately invalid HTTP/1 request, so an old server fails cleanly instead of misreading what follows.','e'],
   h2hdr(12,'04','00',0,'SETTINGS, 12 bytes, stream 0','Every frame starts with these 9 bytes: length, type, flags, stream. Stream 0 is the connection itself.'),
   ['Setting: max concurrent streams','00 03 00 00 00 64','100','','e'],['Setting: initial window size','00 04 00 60 00 00','6 MB','','e']])},
 {from:1,to:0,title:'SETTINGS + ACK',stack:['TCP 443','TLS record','HTTP/2'],say:'The server sends its own settings and acknowledges the browser’s.',
  f:tlsRec([h2hdr(6,'04','00',0,'SETTINGS, 6 bytes'),['Setting: max concurrent streams','00 03 00 00 00 80','128','A server-side cap on parallel requests. Limits like this are part of how servers resist floods of rapidly opened and cancelled streams.','e'],h2hdr(0,'04','01',0,'SETTINGS, ACK flag')])},
 {from:0,to:1,title:'HEADERS, stream 1',stack:['TCP 443','TLS record','HTTP/2'],say:'The first request. Each request gets its own odd-numbered stream.',
  f:tlsRec([h2hdr(17,'01','05',1,'HEADERS, 17 bytes, END_STREAM + END_HEADERS, stream 1'),
   ['Header block','82 87 84 41 8c f1 e3 c2 e5 f2 3a 6b a0 ab 90 f4 ff','GET https://www.example.com/','HPACK: 0x82, 0x87 and 0x84 are one-byte references to a built-in table (:method GET, :scheme https, :path /). The host name is Huffman-coded and added to a table both sides remember.','e']])},
 {from:0,to:1,title:'HEADERS, stream 3',stack:['TCP 443','TLS record','HTTP/2'],say:'A second request goes out without waiting for the first to finish. In HTTP/1.1 it would have had to queue or use another connection.',
  f:tlsRec([h2hdr(12,'01','05',3,'HEADERS, 12 bytes, stream 3'),
   ['Header block','82 87 be 04 87 +7','GET /style.css, same host','0xbe refers to the host name remembered from the previous request, so it costs one byte this time.','e']])},
 {from:1,to:0,title:'Response on stream 1',stack:['TCP 443','TLS record','HTTP/2'],say:'Responses come back tagged with their stream number and can interleave.',
  f:tlsRec([h2hdr(10,'01','04',1,'HEADERS, 10 bytes, END_HEADERS, stream 1'),['Header block','88 5f 87 +7',':status 200, content-type text/html','','e'],
   h2hdr(15,'00','01',1,'DATA, 15 bytes, END_STREAM'),['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','All of this still rides on one TCP connection, so a single lost packet stalls every stream until it is retransmitted. HTTP/3 moves to QUIC to remove that.','e']])}],
 quiz:[
 {q:'What does multiplexing mean in HTTP/2?',a:['Several requests and responses share one connection at the same time','Each request opens a new connection','Requests are sent in strict order','Headers are sent twice'],why:'Frames carry a stream ID, so they can be interleaved and reassembled.'},
 {q:'Which HTTP/2 weakness does HTTP/3 address?',a:['One lost TCP packet stalls every stream','Headers are uncompressed','It cannot use TLS','It needs one connection per file'],why:'QUIC gives each stream independent delivery.'}]},

{id:'http3',name:'HTTP/3',proto:'HTTP3',nodes:['Browser','Web server'],icons:['pc','server'],
 goals:['Explain how a browser learns a site supports HTTP/3.','Relate HTTP/3 frames to QUIC streams.','Say what changes for network monitoring.'],
 intro:'<strong>HTTP/3</strong> is HTTP over QUIC instead of TCP. Requests still have methods, headers and bodies, but each one travels on its own QUIC stream over UDP.',
 steps:[
 {from:1,to:0,title:'Alt-Svc advertisement',proto:'HTTP2',stack:['TCP 443','TLS record','HTTP/2'],w:{l4:'tcp',port:443},say:'A browser’s first visit usually uses HTTP/2. The response carries a header saying HTTP/3 is available on UDP 443.',
  f:tlsRec([h2hdr(11+28,'01','04',1,'HEADERS, stream 1'),['Header block','88 +10',':status 200 and other headers','','e'],['alt-svc header','s:alt-svc: h3=":443"; ma=86400','alt-svc: h3=":443"; ma=86400','“You can reach me over HTTP/3 on port 443 for the next day.” (Shown as text; on the wire it is HPACK-encoded.)','e']])},
 {from:0,to:1,title:'Control stream + SETTINGS',stack:['UDP 443','QUIC short header','STREAM','HTTP/3'],say:'After a QUIC handshake (see the QUIC lesson), the browser opens a one-way control stream and sends its settings.',
  f:q1('00 02',[['STREAM frame header','0a 02 07','stream 2 (client, one-way), 7 bytes','','e'],['Stream type','00','control stream','','e'],['SETTINGS frame','04 04 01 00 07 00','QPACK table capacity 0, blocked streams 0','','e']])},
 {from:0,to:1,title:'Request on stream 0',stack:['UDP 443','QUIC short header','STREAM','HTTP/3'],say:'One request, one stream.',
  f:q1('00 03',[['STREAM frame header','0b 00 14','stream 0, 20 bytes, FIN','FIN closes the request side: there is no body.','e'],['HEADERS frame','01 12','type 1, 18 bytes','','e'],
   ['Header block','00 00 d1 d7 c1 50 0b 65 78 61 6d 70 6c 65 2e 63 6f 6d','GET https://example.com/','QPACK, a relative of HPACK redesigned so that streams do not wait on each other.','e']])},
 {from:1,to:0,title:'Response on stream 0',stack:['UDP 443','QUIC short header','STREAM','HTTP/3'],say:'The reply returns on the same stream. To a firewall or monitoring tool this is just UDP to port 443 with unreadable contents: no visible sequence numbers, flags or even packet numbers. Some networks block UDP 443 so that browsers fall back to HTTP/2, which their tools can inspect.',
  f:q1('00 02',[['STREAM frame header','0b 00 16','stream 0, 22 bytes, FIN','','e'],['HEADERS frame','01 03 00 00 d9',':status 200','','e'],['DATA frame header','00 0f','type 0, 15 bytes','','e'],['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','','e']],true)}],
 quiz:[
 {q:'How does a browser usually discover that a site supports HTTP/3?',a:['An Alt-Svc header or DNS record from an earlier connection','It tries UDP on every port','The TLS certificate says so','The server sends a redirect'],why:'The first visit is typically HTTP/2 over TCP; later ones can go straight to QUIC.'},
 {q:'Which transport does HTTP/3 use?',a:['QUIC over UDP','TCP','SCTP','Raw IP'],why:'QUIC provides the reliability and encryption that TCP and TLS provided before.'}]}
);

Object.assign(OV,{
 wpa2:['Wi-Fi Protected Access 2 (Personal)','Data link (Layer 2)','None','802.11 frames','Binary','IEEE 802.11i',[2]],
 vlan:['Virtual LANs (IEEE 802.1Q)','Data link (Layer 2)','None','Ethernet','4-byte tag in the frame','IEEE 802.1Q',[2]],
 stp:['Spanning Tree Protocol','Data link (Layer 2)','None','Ethernet with LLC','Binary BPDU, 35 bytes','IEEE 802.1D; rapid version is 802.1w',[2]],
 nat:['Network Address Translation','Network (Layer 3), with Layer 4 ports','None','IP','Rewrites headers in place','RFC 3022; private ranges are RFC 1918',[3,4]],
 ospf:['Open Shortest Path First version 2','Network (Layer 3)','None (IP protocol 89)','IP','Binary, 24-byte header','RFC 2328',[3]],
 snmp:['Simple Network Management Protocol','Application (Layer 7)','161; traps on 162','UDP','ASN.1 BER','RFC 3416 (v2), RFC 3414 (v3 security)',[7]],
 syslog:['Syslog','Application (Layer 7)','514; 6514 with TLS','UDP, or TCP with TLS','Text','RFC 5424, RFC 5425',[7]],
 ldap:['Lightweight Directory Access Protocol','Application (Layer 7)','389; 636 with TLS','TCP','ASN.1 BER','RFC 4511',[7]],
 telnet:['Telnet','Application (Layer 7)','23','TCP','Text with inline commands','RFC 854',[7]],
 tftp:['Trivial File Transfer Protocol','Application (Layer 7)','69 for the first packet','UDP','Binary: opcode + data','RFC 1350',[7]],
 rdp:['Remote Desktop Protocol','Application (Layer 7)','3389','TCP (also UDP)','Binary, inside TLS','Microsoft MS-RDPBCGR, MS-CSSP',[7]],
 http2:['Hypertext Transfer Protocol version 2','Application (Layer 7)','443','TCP with TLS','Binary frames','RFC 9113; HPACK is RFC 7541',[7]],
 http3:['Hypertext Transfer Protocol version 3','Application (Layer 7)','443','QUIC over UDP','Binary frames on QUIC streams','RFC 9114; QPACK is RFC 9204',[7]]
});
Object.assign(WRAP,{snmp:{l4:'udp',port:161,lan:true},syslog:{l4:'udp',port:514,lan:true},ldap:{l4:'tcp',port:389,lan:true},telnet:{l4:'tcp',port:23,lan:true},
 tftp:{l4:'udp',port:69,lan:true},rdp:{l4:'tcp',port:3389,lan:true},http2:{l4:'tcp',port:443},http3:{l4:'udp',port:443}});
Object.assign(ADDR,{nat:[PCI,NATPUB,WEB],ospf:['0a 00 0c 01','0a 00 0c 02'],snmp:['c0 a8 0a 05','c0 a8 0a 02'],syslog:['c0 a8 0a 01','c0 a8 0a 09'],ldap:['c0 a8 01 1e','c0 a8 01 0a'],
 telnet:['c0 a8 0a 05','c0 a8 0a 01'],tftp:['c0 a8 0a 02','c0 a8 0a 09'],rdp:['c0 a8 0a 05','c0 a8 01 14'],http2:[PCI,WEB],http3:[PCI,WEB]});

// ---------- defender view for the attack lessons ----------
var DEFEND={
 arpspoof:[['Switch','With Dynamic ARP Inspection on, the forged replies fail the check against the DHCP snooping table. The switch drops them and logs the port.'],
  ['Victim PC','Its ARP table shows the gateway’s MAC address changing, or two IP addresses sharing one MAC. Some systems log a duplicate-address warning.'],
  ['Monitoring','A tool that tracks IP-to-MAC pairings reports the gateway’s address flipping.'],
  ['Controls','DHCP snooping plus Dynamic ARP Inspection; port security; encryption end to end so intercepted traffic is unreadable.']],
 dnspoison:[['Resolver','Logs show a burst of responses that match no outstanding query, and a run of lookups for random names under one domain.'],
  ['Monitoring','An intrusion detection sensor flags many DNS responses with differing transaction IDs for the same question.'],
  ['Users','Nothing visible, unless the forged address leads to a site whose TLS certificate fails validation.'],
  ['Controls','Random source ports and transaction IDs; DNSSEC validation; recursion limited to the organization’s own clients; response rate limiting.']],
 downgrade:[['Browser','The handshake ends with a fatal alert and a connection error. The user sees a failure page, not a weak connection.'],
  ['Web server','Logs record a TLS 1.2 handshake with obsolete cipher suites that never completed.'],
  ['Monitoring','A sudden rise in failed handshakes or in old protocol versions from one network segment.'],
  ['Controls','Disable old protocol versions and weak cipher suites on servers and clients; HSTS so browsers refuse plain HTTP; track negotiated versions.']],
 eviltwin:[['Wireless controller','Wireless intrusion prevention reports a known network name from an unknown BSSID, and a spike in deauthentication frames.'],
  ['Laptop','The network it rejoins is open where it used to be secured. Some systems warn that the security type changed.'],
  ['Help desk','Users report a new sign-in page asking for the Wi-Fi password.'],
  ['Controls','WPA3 or 802.11w so disconnects cannot be forged; 802.1X with server certificate validation; rogue access point detection; turning off auto-join for open networks.']]
};

// ---------- suggested certification mapping: [Security+ SY0-801 domains, Network+ N10-009 domains, CEH module] ----------
var SECP=['','General Security Concepts','Threats, Vulnerabilities, and Attacks','Security Architecture','Security Operations','Security Program Management and Oversight'];
var NETP=['','Networking Concepts','Network Implementation','Network Operations','Network Security','Network Troubleshooting'];
var CERT={journey:[[],[1],''],dhcp:[[],[1,3],''],arp:[[],[1],''],dns:[[],[1,3],''],tcp:[[],[1],''],http:[[],[1],''],http2:[[],[1],''],http3:[[],[1],''],
 eth:[[],[1,2],''],wifi:[[],[2],''],ip:[[],[1],''],ipv6:[[],[1],''],icmp:[[],[1,5],''],udp:[[],[1],''],igmp:[[],[2],''],ntp:[[],[1,3],''],bgp:[[],[2],''],pppoe:[[],[1],''],
 vlan:[[3],[2],''],stp:[[],[2],''],nat:[[],[1],''],ospf:[[],[2],''],
 pop3:[[],[1],''],imap:[[],[1],''],ftp:[[2],[1],''],smb:[[2],[1],''],proxy:[[3],[4],''],socks:[[3],[],''],captive:[[],[4],''],modbus:[[3],[],'IoT and OT Hacking'],
 snmp:[[4],[3],'Enumeration'],syslog:[[4],[3],''],ldap:[[4],[1],'Enumeration'],telnet:[[2],[1],''],tftp:[[],[1],''],rdp:[[2],[1],''],
 ws:[[],[1],''],webrtc:[[],[1],''],sip:[[],[1],''],rtsp:[[],[1],''],rtmp:[[],[1],''],
 https:[[3],[1],''],tls:[[1,3],[4],'Cryptography'],tls12:[[1,3],[4],'Cryptography'],quic:[[],[1],''],ssh:[[3],[1,4],''],smtp:[[3],[1],''],doh:[[3],[],''],dnssec:[[3],[4],''],
 wpa3:[[3,4],[2,4],'Hacking Wireless Networks'],wpa2:[[3,4],[2,4],'Hacking Wireless Networks'],dot1x:[[3,4],[4],''],krb:[[4],[4],''],ipsec:[[3],[4],''],wg:[[3],[4],''],
 arpspoof:[[2],[4],'Sniffing'],dnspoison:[[2],[4],'Sniffing'],downgrade:[[2],[],'Cryptography'],eviltwin:[[2],[4],'Hacking Wireless Networks']};

// ---------- Wireshark display filters ----------
var WSF={journey:'dns || tcp.port == 80',dhcp:'dhcp',arp:'arp',dns:'dns',tcp:'tcp.flags.syn == 1 || tcp.flags.fin == 1',http:'http',http2:'http2',http3:'http3',
 eth:'eth',wifi:'wlan.fc.type == 0',ip:'ip',ipv6:'icmpv6',icmp:'icmp',udp:'udp',igmp:'igmp',ntp:'ntp',bgp:'bgp',pppoe:'pppoed || pppoes',vlan:'vlan',stp:'stp',nat:'tcp.flags.syn == 1',ospf:'ospf',
 pop3:'pop',imap:'imap',ftp:'ftp || ftp-data',smb:'smb2',proxy:'http.request.method == "CONNECT"',socks:'socks',captive:'http.response.code == 302',modbus:'modbus',
 snmp:'snmp',syslog:'syslog',ldap:'ldap',telnet:'telnet',tftp:'tftp',rdp:'rdp || tpkt',
 ws:'websocket',webrtc:'stun || dtls',sip:'sip || rtp',rtsp:'rtsp || rtp',rtmp:'rtmpt',
 https:'tls',tls:'tls.handshake',tls12:'tls.handshake',quic:'quic',ssh:'ssh',smtp:'smtp',doh:'tcp.port == 443 && tls',dnssec:'dns.resp.type == 46 || dns.resp.type == 48 || dns.resp.type == 43',
 wpa3:'wlan.fixed.auth.alg == 3 || eapol',wpa2:'eapol',dot1x:'eapol || radius',krb:'kerberos',ipsec:'isakmp || esp',wg:'wg',
 arpspoof:'arp.duplicate-address-detected',dnspoison:'dns.flags.response == 1',downgrade:'tls.handshake.type == 2 || tls.alert_message',eviltwin:'wlan.fc.type_subtype == 0x000c || wlan.fc.type_subtype == 0x0008'};

GLOSSARY=GLOSSARY.concat([
 ['Access port','A switch port that belongs to one VLAN and carries untagged frames.'],
 ['Alt-Svc','An HTTP header telling a browser the same site is reachable another way, such as HTTP/3.'],
 ['Autonomous system','A network under one routing policy, identified by a number and connected to others with BGP.'],
 ['BER','Basic Encoding Rules. The tag, length, value encoding used by SNMP and LDAP.'],
 ['BPDU','Bridge Protocol Data Unit. The message switches exchange to build the spanning tree.'],
 ['BPDU Guard','Shuts down a user-facing switch port that receives a spanning tree message.'],
 ['Captive portal','A network that intercepts a new client’s web traffic until the user signs in or accepts terms.'],
 ['Community string','The shared, cleartext password of SNMP versions 1 and 2c.'],
 ['CredSSP','The protocol that delivers Network Level Authentication for remote desktop.'],
 ['Defense in depth','Using several independent controls so that one failure does not expose the system.'],
 ['Distinguished name','The full path of an entry in an LDAP directory, such as uid=alice,ou=people,dc=example,dc=org.'],
 ['DTLS','Datagram TLS. TLS adapted to run over UDP.'],
 ['Ephemeral port','A temporary source port a client picks for one connection or exchange.'],
 ['Facility and severity','The two numbers packed into a syslog priority: where a message came from and how urgent it is.'],
 ['HPACK / QPACK','The header compression schemes of HTTP/2 and HTTP/3.'],
 ['HSTS','HTTP Strict Transport Security. A header telling browsers to use only HTTPS for a site.'],
 ['ICE','Interactive Connectivity Establishment. How WebRTC peers find a working path through NAT.'],
 ['IGMP snooping','A switch feature that forwards multicast only to ports with interested receivers.'],
 ['Link-local address','An IPv6 address valid only on the local link, starting fe80.'],
 ['MBAP header','The seven-byte header Modbus/TCP puts in front of each request.'],
 ['MTU','Maximum transmission unit. The largest packet a link will carry: 1500 bytes on Ethernet.'],
 ['Multiplexing','Carrying several independent requests on one connection at once.'],
 ['NAT','Network address translation. Rewriting addresses and ports so many private hosts share one public address.'],
 ['Network Level Authentication','Requiring a remote desktop user to authenticate before a session is created.'],
 ['Passive mode','The FTP mode in which the client opens the data connection, which works through firewalls and NAT.'],
 ['PMF','Protected Management Frames (802.11w). Authenticates Wi-Fi control frames such as deauthentication.'],
 ['Root bridge','The switch at the top of the spanning tree, chosen by lowest bridge ID.'],
 ['RPKI','Resource Public Key Infrastructure. Signed records of which network may announce which address block.'],
 ['RTP / SRTP','Real-time Transport Protocol, which carries audio and video, and its encrypted form.'],
 ['SDP','Session Description Protocol. Text describing a media session’s addresses, ports and codecs.'],
 ['SLAAC','Stateless address autoconfiguration. An IPv6 host building its own address from an advertised prefix.'],
 ['SMB signing','Authenticating each SMB message so it cannot be altered or relayed.'],
 ['Stratum','An NTP server’s distance from a reference clock.'],
 ['Stream','An independent, numbered exchange within one HTTP/2 or QUIC connection.'],
 ['STUN','A protocol that tells a client its public address and port as seen from outside its NAT.'],
 ['Trunk','A link between switches that carries several VLANs, each frame tagged with its VLAN ID.'],
 ['Trust anchor','A key a validator trusts without further proof, such as the DNS root key.'],
 ['VLAN','Virtual LAN. A separate broadcast domain defined on shared switches.']
]).sort(function(a,b){return a[0].toLowerCase()<b[0].toLowerCase()?-1:1;});

GROUPS[0].ids=GROUPS[0].ids.concat(['http2','http3']);
GROUPS[1].ids=['eth','vlan','stp','wifi','ip','ipv6','icmp','udp','nat','igmp','ntp','ospf','bgp','pppoe'];
GROUPS[5].ids.unshift('wpa2');
GROUPS.splice(3,0,{id:'mgmt',name:'Management',blurb:'How administrators monitor, log, look up and reach their systems.',ids:['snmp','syslog','ldap','telnet','tftp','rdp']});
