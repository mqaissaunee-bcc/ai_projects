// ---------- network basics ----------
var PCB='00 1b 21 3a 4f 22';
function ethFrame(d,s,dwhy,swhy){return [
  ['Destination MAC',d,m(d),dwhy||''],['Source MAC',s,m(s),swhy||''],
  ['EtherType','08 00','IPv4','Values of 0x0600 and above name the payload protocol. An 802.1Q VLAN tag (0x8100) would sit just before this field on a trunk link.'],
  ['Payload','45 00 00 2e +42','an IPv4 packet, 46 bytes','46 bytes is the minimum. Shorter data is padded so the whole frame reaches 64 bytes.'],
  ['Frame check sequence','8d 2a 7c 51','CRC-32','Lets the receiver discard corrupted frames. Capture tools rarely show it because the network card strips it.']];}
var ICMP_R=[['ICMP type, code','00 00','echo reply',''],['ICMP checksum','ff 4b','illustrative',''],['Identifier, sequence','00 01 00 01','id 1, seq 1','Copied from the request so the sender can match them.'],['Data','61 62 63 64 +52','56 bytes, echoed back','']];
function icmpErr(type,ttxt,code,ctxt,ipHdr,ipTxt,l4,l4Txt,why){return [
  ['Type',type,ttxt,''],['Code',code,ctxt,''],['Checksum','f4 ff','illustrative',''],['Unused','00 00 00 00','zero',''],
  ['Original IP header',ipHdr,ipTxt,why||'ICMP errors quote the packet that caused them so the sender can tell which conversation failed.'],
  ['Original transport header',l4,l4Txt,'The first 8 bytes: enough to recover the port numbers.']];}
var LL_PC='fe 80 00 00 00 00 00 00 3e 22 fb ff fe 4a 91 07', LL_RT='fe 80 00 00 00 00 00 00 9e 53 22 ff fe 0e a4 10';
var ALLR='ff 02 00 00 00 00 00 00 00 00 00 00 00 00 00 02', ALLN='ff 02 00 00 00 00 00 00 00 00 00 00 00 00 00 01', SOLN='ff 02 00 00 00 00 00 00 00 00 00 01 ff 0e a4 10';
function ip6(plen,src,stxt,dst,dtxt,dwhy){return L('IPv6',[
  ['Version, traffic class, flow label','60 00 00 00','version 6','The first 4 bits are the version. The rest are QoS marking and a flow label.'],
  ['Payload length',plen,num(plen)+' bytes','There is no header-length field: the IPv6 header is always 40 bytes. There is no checksum either.'],
  ['Next header','3a','58 = ICMPv6','Does the job of IPv4’s protocol field, and chains extension headers.'],
  ['Hop limit','ff','255','Neighbor Discovery requires 255. A packet that has crossed any router arrives with less and is rejected, so off-link attackers cannot forge these.'],
  ['Source address',src,stxt,''],
  ['Destination address',dst,dtxt,dwhy||'']]);}
function igmp(type,ttxt,mrt,group,gtxt,why){
  var b=[parseInt(type,16),parseInt(mrt,16),0,0].concat(group.split(' ').map(function(h){return parseInt(h,16);}));
  return [['Type',type,ttxt,''],['Max response time',mrt,mrt==='00'?'0 (unused here)':(parseInt(mrt,16)/10)+' seconds',''],['Checksum',hx(ipsum(b),2),'computed',''],['Group address',group,gtxt,why||'']];}
function ntpTs(unix,frac){return hx(unix+2208988800,4)+' '+frac;}
function bgpHead(len,type,ttxt){return [
  ['Marker','ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff ff','16 bytes of ones','Once used for authentication. Now just a fixed pattern that helps find message boundaries in the TCP stream.'],
  ['Length',len,num(len)+' bytes',''],['Type',type,ttxt,'']];}
function pppoe(code,ctxt,sid,len,tags){return [
  ['Version + type','11','version 1, type 1',''],['Code',code,ctxt,''],
  ['Session ID',sid,sid==='00 00'?'0 (none yet)':'0x'+sid.replace(' ',''),''],
  ['Length',len,num(len)+' bytes','']].concat(tags);}
var T_SVC=['Tag: Service-Name','01 01 00 00','empty: any service',''], T_UNIQ=['Tag: Host-Uniq','01 03 00 04 7c 19 a0 3e','4-byte value chosen by the client','Lets the client match replies to its own request.'],
    T_COOKIE=['Tag: AC-Cookie','01 04 00 10 5e 21 +14','16 bytes','The server stays stateless until the client echoes this back, which blunts discovery floods.'];

P.push(
{id:'eth',name:'Ethernet & switches',proto:'Ethernet',nodes:['PC A','Switch','PC B'],icons:['pc','switch','pc'],
 goals:['Label the parts of an Ethernet frame.','Explain how a switch learns which MAC address is on which port.','Describe flooding and when it happens.'],
 intro:'<strong>Ethernet</strong> carries frames between devices on the same LAN. A <strong>switch</strong> learns where each device is by reading source addresses, then delivers frames only where they need to go.',
 steps:[
 {from:0,to:1,title:'Frame from A arrives',stack:['Ethernet','Frame contents'],
  say:'PC A sends a frame to PC B. The switch reads the source address and records “A is on port 1”. It has not seen B yet.',
  f:ethFrame(PCB,PCM,'PC B. The switch looks this up in its MAC address table and finds nothing.','The switch learns from this field, never from the destination.')},
 {from:1,to:2,title:'Unknown destination: flood',stack:['Ethernet','Frame contents'],
  say:'With no entry for B, the switch sends a copy out of every other port. The frame is unchanged. Other devices ignore it because the destination is not theirs.',
  f:ethFrame(PCB,PCM,'Still B. A switch never rewrites addresses.','An attacker can exploit learning by sending frames from thousands of fake source addresses until the table is full, forcing the switch to flood everything. Port security limits addresses per port.')},
 {from:2,to:1,title:'Reply from B arrives',stack:['Ethernet','Frame contents'],
  say:'PC B answers. The switch learns “B is on port 2”.',
  f:ethFrame(PCM,PCB,'PC A, which the switch already knows is on port 1.','Now recorded against port 2.')},
 {from:1,to:0,title:'Known destination: forward',stack:['Ethernet','Frame contents'],
  say:'This time the switch sends the frame out of port 1 only. Entries age out after about five minutes of silence.',
  f:ethFrame(PCM,PCB,'','')}],
 quiz:[
 {q:'A switch receives a frame for a MAC address that is not in its table. What does it do?',a:['Floods it out of every port except the one it came in on','Drops it','Sends it back to the sender','Sends an ARP request'],why:'Flooding guarantees delivery while the switch is still learning.'},
 {q:'Which field does a switch use to build its MAC address table?',a:['Source MAC','Destination MAC','EtherType','Frame check sequence'],why:'The source address shows which port a device is reachable through.'}]},

{id:'ip',name:'IPv4',proto:'IPv4',nodes:['PC','Router','Web server'],icons:['pc','router','server'],
 goals:['Identify which fields of a packet change at each router and which do not.','Explain the purpose of TTL and the header checksum.','Relate MAC addresses to hops and IP addresses to endpoints.'],
 intro:'<strong>IPv4</strong> gets a packet from one network to another. Follow one ping through a router and watch what changes: the MAC addresses, the TTL and the checksum. The IP addresses stay put.',
 steps:[
 {from:0,to:1,title:'Packet leaves the PC',stack:['IPv4','ICMP'],w:{l3:'01',ipto:2,ttl:64},
  say:'The PC addresses the packet to the web server, but hands the frame to its router. (Address translation, which would also rewrite the source address, is left out here.)',f:ICMP},
 {from:1,to:2,title:'Router forwards it',stack:['IPv4','ICMP'],w:{l3:'01',ipfrom:0,ttl:63},
  say:'The router lowers the TTL by one, recomputes the header checksum, and builds a new frame for the next hop. Compare the Ethernet and IPv4 fields with the previous packet.',f:ICMP},
 {from:2,to:1,title:'Reply leaves the server',stack:['IPv4','ICMP'],w:{l3:'01',ipto:0,ttl:64},
  say:'The server swaps source and destination and replies with a fresh TTL.',f:ICMP_R},
 {from:1,to:0,title:'Router delivers the reply',stack:['IPv4','ICMP'],w:{l3:'01',ipfrom:2,ttl:63},
  say:'One hop later the TTL is 63 again. The PC can count hops by subtracting from the usual starting values of 64, 128 or 255.',f:ICMP_R}],
 quiz:[
 {q:'A packet crosses three routers. Which of these is the same at the destination as at the source?',a:['The source and destination IP addresses','The TTL','The header checksum','The source MAC address'],why:'Without NAT, IP addresses are end to end. TTL, checksum and MAC addresses change at every hop.'},
 {q:'What happens when a router receives a packet with TTL 1 that is not for itself?',a:['It drops the packet and sends ICMP Time Exceeded','It forwards it with TTL 0','It resets the TTL to 64','It fragments the packet'],why:'TTL exists to stop packets circling forever. Traceroute is built on this behavior.'}]},

{id:'ipv6',name:'IPv6',proto:'ICMPv6',nodes:['PC','Router'],icons:['pc','router'],
 goals:['Read the fixed 40-byte IPv6 header.','Explain how a host configures its own address from a Router Advertisement.','Name what replaces ARP in IPv6.'],
 intro:'<strong>IPv6</strong> has 128-bit addresses and a simpler header. A host can configure itself with no DHCP server: it asks for a router, learns the network prefix, and builds its own address.',
 steps:[
 {from:0,to:1,title:'Router Solicitation',stack:['IPv6','ICMPv6'],w:{l2:true,lan:true,et:['86 dd','IPv6'],dmac:'33 33 00 00 00 02',dmacWhy:'IPv6 multicast maps to 33:33 plus the last four bytes of the address. There is no broadcast in IPv6.'},
  say:'The PC already has a link-local address it made up from its MAC. It asks any router on the link to identify itself.',
  f:ip6('00 10',LL_PC,'fe80::3e22:fbff:fe4a:9107',ALLR,'ff02::2 (all routers)','A multicast group that only routers listen to.').concat([
   ['Type','85','133 = Router Solicitation',''],['Code','00','0',''],['Checksum','7b b8','illustrative','ICMPv6 checksums cover a pseudo-header with the addresses, since IPv6 itself has none.'],['Reserved','00 00 00 00','zero',''],
   ['Option: source link-layer address','01 01 '+PCM,m(PCM),'Saves the router a lookup when it replies.']])},
 {from:1,to:0,title:'Router Advertisement',stack:['IPv6','ICMPv6'],w:{l2:true,lan:true,et:['86 dd','IPv6'],dmac:'33 33 00 00 00 01'},
  say:'The router announces the network prefix. The PC combines it with its own interface identifier to make a global address. This is SLAAC.',
  f:ip6('00 38',LL_RT,'fe80::9e53:22ff:fe0e:a410',ALLN,'ff02::1 (all nodes)').concat([
   ['Type','86','134 = Router Advertisement','Unauthenticated. A rogue device sending these can become everyone’s default gateway. Switches defend with RA Guard.'],['Code','00','0',''],['Checksum','4e 21','illustrative',''],
   ['Hop limit, flags','40 00','suggest hop limit 64; M and O flags clear','M = 0 means “do not use DHCPv6 for addresses”.'],
   ['Router lifetime','07 08','1800 seconds','How long this router may be used as a default gateway.'],
   ['Reachable + retransmit timers','00 00 00 00 00 00 00 00','unspecified',''],
   ['Option: source link-layer address','01 01 '+RTM,m(RTM),''],
   ['Option: prefix information','03 04 40 c0','type 3, prefix length 64, on-link + autonomous','The autonomous flag permits SLAAC.'],
   ['Valid + preferred lifetimes','00 27 8d 00 00 09 3a 80','30 days, 7 days',''],
   ['Reserved','00 00 00 00','zero',''],
   ['Prefix','20 01 0d b8 00 01 00 00 00 00 00 00 00 00 00 00','2001:db8:1::/64','']])},
 {from:0,to:1,title:'Neighbor Solicitation',stack:['IPv6','ICMPv6'],w:{l2:true,lan:true,et:['86 dd','IPv6'],dmac:'33 33 ff 0e a4 10'},
  say:'To send anything through the router, the PC needs its MAC address. Neighbor Discovery does what ARP does in IPv4.',
  f:ip6('00 20',LL_PC,'fe80::3e22:fbff:fe4a:9107',SOLN,'ff02::1:ff0e:a410','The solicited-node group for the target: only devices whose address ends in 0e:a410 listen, instead of the whole LAN.').concat([
   ['Type','87','135 = Neighbor Solicitation',''],['Code','00','0',''],['Checksum','a0 3c','illustrative',''],['Reserved','00 00 00 00','zero',''],
   ['Target address',LL_RT,'fe80::9e53:22ff:fe0e:a410','“Who has this address?”'],
   ['Option: source link-layer address','01 01 '+PCM,m(PCM),'']])},
 {from:1,to:0,title:'Neighbor Advertisement',stack:['IPv6','ICMPv6'],w:{l2:true,lan:true,et:['86 dd','IPv6']},
  say:'The router answers directly. Like ARP, nothing proves the answer is honest.',
  f:ip6('00 20',LL_RT,'fe80::9e53:22ff:fe0e:a410',LL_PC,'fe80::3e22:fbff:fe4a:9107').concat([
   ['Type','88','136 = Neighbor Advertisement',''],['Code','00','0',''],['Checksum','19 d2','illustrative',''],
   ['Flags','e0 00 00 00','Router, Solicited, Override',''],
   ['Target address',LL_RT,'fe80::9e53:22ff:fe0e:a410',''],
   ['Option: target link-layer address','02 01 '+RTM,m(RTM),'The answer.']])}],
 quiz:[
 {q:'What does IPv6 use instead of ARP?',a:['ICMPv6 Neighbor Discovery','DHCPv6','Broadcast frames','DNS'],why:'Neighbor Solicitation and Advertisement resolve addresses using multicast.'},
 {q:'How does a host build an address with SLAAC?',a:['It joins the advertised /64 prefix to its own interface identifier','It asks a DHCP server','It copies the router’s address','It uses its IPv4 address'],why:'The Router Advertisement supplies the prefix; the host supplies the other 64 bits.'}]},

{id:'icmp',name:'ICMP',proto:'ICMP',nodes:['PC','Router','Web server'],icons:['pc','router','server'],
 goals:['Tell ICMP query messages from ICMP error messages.','Explain how ping measures reachability.','Explain how traceroute uses TTL and Time Exceeded.'],
 intro:'<strong>ICMP</strong> is the network’s error and diagnostics channel. Ping and traceroute are both built on it.',
 steps:[
 {from:0,to:2,title:'Echo request (ping)',stack:['IPv4','ICMP'],w:{l3:'01'},
  say:'Ping sends an echo request and times the reply.',f:ICMP},
 {from:2,to:0,title:'Echo reply',stack:['IPv4','ICMP'],w:{l3:'01'},
  say:'The server returns the same data. No reply does not prove the host is down: many firewalls drop echo requests.',f:ICMP_R},
 {from:0,to:1,title:'Traceroute probe, TTL 1',stack:['UDP','Probe data'],w:{l4:'udp',sp:'c7 3a',dp:'82 9a',ipto:2,ttl:1},
  say:'Traceroute sends a packet for the server with TTL set to 1, knowing it will die at the first router.',
  f:[['Probe data','40 41 42 43 +28','32 bytes of filler','Port 33434 is chosen because nothing is likely to be listening there.']]},
 {from:1,to:0,title:'Time Exceeded',stack:['IPv4','ICMP'],w:{l3:'01',lan:true},
  say:'The router discards the probe and reports back, revealing its own address. Traceroute repeats with TTL 2, 3 and so on to map each hop.',
  f:icmpErr('0b','11 = Time Exceeded','00','TTL expired in transit','45 00 00 3c +16','the probe’s IP header, 20 bytes','c7 3a 82 9a 00 28 7a 0c','UDP 51002 → 33434')}],
 quiz:[
 {q:'How does traceroute discover the routers along a path?',a:['It sends packets with increasing TTL and reads the Time Exceeded replies','It asks each router for its routing table','It reads the IP record-route option','It pings the broadcast address'],why:'Each router that drops a probe identifies itself in the ICMP error.'},
 {q:'A ping gets no reply. What can you conclude?',a:['Only that no reply came back; ICMP may be filtered','The host is powered off','DNS is broken','The route is asymmetric'],why:'Firewalls commonly drop echo requests or replies.'}]},

{id:'udp',name:'UDP',proto:'UDP',nodes:['PC','Server'],icons:['pc','server'],
 goals:['Read the four fields of a UDP header.','Contrast UDP with TCP: no handshake, no ordering, no retransmission.','Explain what happens when a datagram reaches a closed port.'],
 intro:'<strong>UDP</strong> adds port numbers to IP and little else. There is no connection, no acknowledgment and no ordering, which makes it fast and simple. DNS, DHCP, NTP, VoIP and QUIC all run on it.',
 steps:[
 {from:0,to:1,title:'Datagram to port 5001',stack:['IPv4','UDP','Data'],w:{l3:'11'},
  say:'No handshake: the first packet already carries data.',
  f:udp('c7 3a','13 89','00 0f','An ephemeral port, so the reply can find its way back.','').concat([['Data','s:status?','status?','Seven bytes of application data.']])},
 {from:1,to:0,title:'Reply datagram',stack:['IPv4','UDP','Data'],w:{l3:'11'},
  say:'The application answers. If either packet had been lost, UDP would not notice; the application has to cope.',
  f:udp('13 89','c7 3a','00 11').concat([['Data','s:all clear','all clear','']])},
 {from:0,to:1,title:'Datagram to a closed port',stack:['IPv4','UDP','Data'],w:{l3:'11'},
  say:'Now the PC sends to port 5002, where nothing is listening.',
  f:udp('c7 3a','13 8a','00 0f').concat([['Data','s:status?','status?','']])},
 {from:1,to:0,title:'ICMP port unreachable',stack:['IPv4','ICMP'],w:{l3:'01'},
  say:'UDP has no way to refuse a packet, so the operating system answers with ICMP. Port scanners read this message to tell closed UDP ports from open or filtered ones.',
  f:icmpErr('03','3 = Destination Unreachable','03','port unreachable','45 00 00 23 +16','the datagram’s IP header, 20 bytes','c7 3a 13 8a 00 0f 7a 0c','UDP 51002 → 5002')}],
 quiz:[
 {q:'What does UDP add on top of IP?',a:['Port numbers and a checksum','Reliable delivery','Ordering','A handshake'],why:'Everything else is left to the application.'},
 {q:'Why is UDP attractive for amplification attacks?',a:['With no handshake, the source address is easy to spoof','It is encrypted','It uses larger packets','It bypasses routers'],why:'A small spoofed request can trigger a large reply aimed at the victim.'}]},

{id:'igmp',name:'IGMP & multicast',proto:'IGMP',nodes:['TV box','Router'],icons:['tv','router'],
 goals:['Explain how a host joins and leaves a multicast group.','Map a multicast IP address to its Ethernet address.','Describe what IGMP snooping does on a switch.'],
 intro:'<strong>Multicast</strong> delivers one stream to many receivers. <strong>IGMP</strong> is how a receiver tells its router which streams it wants, so the stream is only sent where someone is watching.',
 steps:[
 {from:0,to:1,title:'Membership Report (join)',stack:['IPv4','IGMP'],w:{l3:'02',lan:true,ttl:1,dst:'ef 01 01 01',dmac:'01 00 5e 01 01 01',dmacWhy:'Multicast IPs map to 01:00:5e plus the low 23 bits of the address.'},
  say:'The TV box tunes to a channel carried on group 239.1.1.1 and announces that it wants it.',
  f:igmp('16','0x16 = IGMPv2 Membership Report','00','ef 01 01 01','239.1.1.1','The report is addressed to the group itself. TTL is 1: IGMP never leaves the local network.')},
 {from:1,to:0,title:'General Query',stack:['IPv4','IGMP'],w:{l3:'02',lan:true,ttl:1,dst:'e0 00 00 01',dmac:'01 00 5e 00 00 01'},
  say:'Every so often the router asks all hosts which groups are still wanted.',
  f:igmp('11','0x11 = Membership Query','64','00 00 00 00','0.0.0.0 (all groups)','Sent to 224.0.0.1, the all-hosts group.')},
 {from:0,to:1,title:'Membership Report (still here)',stack:['IPv4','IGMP'],w:{l3:'02',lan:true,ttl:1,dst:'ef 01 01 01',dmac:'01 00 5e 01 01 01'},
  say:'The TV box answers after a short random delay. If another member answers first, it stays quiet. A switch doing IGMP snooping listens to these reports to send the stream only to ports with members.',
  f:igmp('16','0x16 = IGMPv2 Membership Report','00','ef 01 01 01','239.1.1.1')},
 {from:0,to:1,title:'Leave Group',stack:['IPv4','IGMP'],w:{l3:'02',lan:true,ttl:1,dst:'e0 00 00 02',dmac:'01 00 5e 00 00 02'},
  say:'The viewer changes channel. The router checks whether anyone else wants the group and, if not, stops forwarding it.',
  f:igmp('17','0x17 = Leave Group','00','ef 01 01 01','239.1.1.1','Sent to 224.0.0.2, the all-routers group.')}],
 quiz:[
 {q:'What does IGMP snooping on a switch prevent?',a:['Multicast being flooded to every port','Unauthorized hosts joining the VLAN','Broadcast storms from ARP','Duplicate IP addresses'],why:'Without it, a switch treats multicast like broadcast.'},
 {q:'Why do IGMP messages have a TTL of 1?',a:['They are only meaningful on the local network','To make them faster','Because multicast cannot be routed','To avoid fragmentation'],why:'IGMP is between hosts and their first-hop router. Routers use other protocols, such as PIM, between themselves.'}]},

{id:'ntp',name:'NTP',proto:'NTP',nodes:['PC','NTP server'],icons:['pc','server'],
 goals:['Explain how four timestamps give both clock offset and network delay.','Read the stratum field.','Say why accurate time matters for security.'],
 intro:'<strong>NTP</strong> keeps clocks in step. Kerberos tickets, certificate validity, log correlation and one-time passwords all depend on it.',
 steps:[
 {from:0,to:1,title:'Client request',stack:['UDP 123','NTP'],w:{l4:'udp',port:123,eph:123},
  say:'The PC notes the time it sends the request (T1).',
  f:[['Leap, version, mode','23','no warning, version 4, mode 3 (client)',''],
   ['Stratum','00','unspecified',''],['Poll interval','06','2^6 = 64 seconds',''],['Precision','ec','2^-20 seconds',''],
   ['Root delay + dispersion','00 00 00 00 00 00 00 00','zero in a client request',''],['Reference ID','00 00 00 00','none',''],
   ['Reference timestamp','00 00 00 00 00 00 00 00','zero',''],['Origin timestamp','00 00 00 00 00 00 00 00','zero',''],['Receive timestamp','00 00 00 00 00 00 00 00','zero',''],
   ['Transmit timestamp (T1)',ntpTs(1795655220,'1a 3d 70 a4'),'2026-11-26 01:07:00.102 UTC by the PC’s clock','Seconds since 1900 in the first four bytes, a binary fraction in the last four. The 32-bit seconds field wraps in 2036.']]},
 {from:1,to:0,title:'Server response',stack:['UDP 123','NTP'],w:{l4:'udp',port:123,eph:123},
  say:'The server adds when it received the request (T2) and when it replied (T3). The PC records the arrival time (T4) and computes offset = ((T2 − T1) + (T3 − T4)) / 2.',
  f:[['Leap, version, mode','24','no warning, version 4, mode 4 (server)',''],
   ['Stratum','02','2','Distance from a reference clock. Stratum 1 servers are attached to GPS or atomic clocks.'],['Poll interval','06','64 seconds',''],['Precision','e9','2^-23 seconds',''],
   ['Root delay + dispersion','00 00 02 4a 00 00 05 1e','about 9 ms and 20 ms','Total delay and error back to the reference clock.'],
   ['Reference ID','c0 00 02 7b','192.0.2.123','The stratum 1 server this one syncs to.'],
   ['Reference timestamp',ntpTs(1795655168,'8b 43 95 81'),'when the server’s clock was last set',''],
   ['Origin timestamp (T1)',ntpTs(1795655220,'1a 3d 70 a4'),'copied from the request','Also works as a nonce: an off-path attacker who cannot see T1 cannot forge a matching reply.'],
   ['Receive timestamp (T2)',ntpTs(1795655222,'55 c2 8f 5c'),'2026-11-26 01:07:02.335 UTC by the server’s clock',''],
   ['Transmit timestamp (T3)',ntpTs(1795655222,'55 e3 53 f8'),'2026-11-26 01:07:02.336 UTC','Plain NTP is unauthenticated. An on-path attacker can shift a victim’s clock, which can make expired certificates look valid. Network Time Security (NTS) adds authentication.']]}],
 quiz:[
 {q:'A server reports stratum 2. What does that mean?',a:['It synchronizes to a stratum 1 server','It has two network interfaces','It is accurate to 2 milliseconds','It is the second-best server'],why:'Stratum counts hops from a reference clock.'},
 {q:'Which of these breaks if a domain member’s clock is 10 minutes wrong?',a:['Kerberos authentication','ARP resolution','Ethernet switching','DHCP leases'],why:'Kerberos rejects authenticators outside a five-minute window by default.'}]},

{id:'bgp',name:'BGP',proto:'BGP',nodes:['ISP router','Transit router'],icons:['router','router'],
 goals:['Describe how two BGP routers open a session.','Read the attributes of a route announcement.','Explain why BGP is vulnerable to route hijacking.'],
 intro:'<strong>BGP</strong> is how the networks that make up the internet tell each other which addresses they can reach. It runs over TCP between routers that have been configured as peers, and it largely takes each peer’s word.',
 steps:[
 {from:0,to:1,title:'OPEN',stack:['TCP 179','BGP'],
  say:'After the TCP handshake, each router introduces itself with its autonomous system number.',
  f:bgpHead('00 1d','01','1 = OPEN').concat([
   ['Version','04','BGP-4',''],['My autonomous system','fb f4','AS 64500','Each organization that runs its own routing policy has an AS number.'],
   ['Hold time','00 b4','180 seconds','If nothing is heard for this long, the session is torn down and its routes withdrawn.'],
   ['BGP identifier','c6 33 64 01','198.51.100.1',''],['Optional parameters length','00','none','Real sessions advertise capabilities here, such as 4-byte AS numbers.']])},
 {from:1,to:0,title:'OPEN',stack:['TCP 179','BGP'],
  say:'The peer does the same. Each side checks the AS number against its configuration.',
  f:bgpHead('00 1d','01','1 = OPEN').concat([
   ['Version','04','BGP-4',''],['My autonomous system','fb fe','AS 64510',''],['Hold time','00 b4','180 seconds',''],['BGP identifier','c6 33 64 02','198.51.100.2',''],['Optional parameters length','00','none','']])},
 {from:0,to:1,title:'KEEPALIVE',stack:['TCP 179','BGP'],
  say:'A header with nothing after it confirms the OPEN. Keepalives then repeat about every 60 seconds.',
  f:bgpHead('00 13','04','4 = KEEPALIVE')},
 {from:0,to:1,title:'UPDATE: announce a prefix',stack:['TCP 179','BGP'],
  say:'The ISP announces that it can reach 203.0.113.0/24. The peer will pass this on to its own neighbors, adding its AS to the path.',
  f:bgpHead('00 2d','02','2 = UPDATE').concat([
   ['Withdrawn routes length','00 00','none',''],['Path attributes length','00 12','18 bytes',''],
   ['Attribute: ORIGIN','40 01 01 00','IGP','How the route entered BGP.'],
   ['Attribute: AS_PATH','40 02 04 02 01 fb f4','sequence of 1: AS 64500','The list of networks the announcement has crossed. Routers prefer shorter paths and reject paths containing their own AS, which prevents loops.'],
   ['Attribute: NEXT_HOP','40 03 04 c6 33 64 01','198.51.100.1','Where to send traffic for this prefix.'],
   ['Prefix','18 cb 00 71','203.0.113.0/24','Nothing in BGP itself proves AS 64500 is entitled to announce this. A mistaken or malicious announcement of someone else’s prefix can pull their traffic away: a route hijack. RPKI lets networks publish and check who may originate each prefix.']])}],
 quiz:[
 {q:'What stops a BGP announcement looping forever between networks?',a:['A router rejects any path that already contains its own AS number','The TTL field','The hold timer','TCP sequence numbers'],why:'AS_PATH doubles as loop prevention.'},
 {q:'What does RPKI add to BGP?',a:['A signed record of which AS may originate a prefix','Encryption of BGP sessions','Faster convergence','Automatic peering'],why:'Route origin validation lets routers drop announcements from the wrong origin.'}]},

{id:'pppoe',name:'PPPoE',proto:'PPPoE',nodes:['Home router','Access server'],icons:['router','server'],
 goals:['Order the four PPPoE discovery messages.','Explain what the session ID is for.','Say why PPPoE links have an MTU of 1492.'],
 intro:'<strong>PPPoE</strong> lets an internet provider run a point-to-point session, with a login, over Ethernet. Many DSL and fiber connections still start this way.',
 steps:[
 {from:0,to:1,title:'PADI (initiation)',stack:['Ethernet','PPPoE discovery'],w:{l2:true,lan:true,et:['88 63','PPPoE discovery'],dmac:BC,dmacWhy:'Broadcast: the router does not know the access server’s address yet.'},
  say:'The home router looks for an access server.',f:pppoe('09','PADI','00 00','00 0c',[T_SVC,T_UNIQ])},
 {from:1,to:0,title:'PADO (offer)',stack:['Ethernet','PPPoE discovery'],w:{l2:true,lan:true,et:['88 63','PPPoE discovery']},
  say:'An access server answers. There may be several offers.',
  f:pppoe('07','PADO','00 00','00 29',[T_SVC,['Tag: AC-Name','01 02 00 05 69 73 70 30 31','isp01',''],T_UNIQ,T_COOKIE])},
 {from:0,to:1,title:'PADR (request)',stack:['Ethernet','PPPoE discovery'],w:{l2:true,lan:true,et:['88 63','PPPoE discovery']},
  say:'The router picks one and asks for a session, returning the cookie.',f:pppoe('19','PADR','00 00','00 20',[T_SVC,T_UNIQ,T_COOKIE])},
 {from:1,to:0,title:'PADS (session confirmed)',stack:['Ethernet','PPPoE discovery'],w:{l2:true,lan:true,et:['88 63','PPPoE discovery']},
  say:'The server assigns a session ID. Every later frame carries it.',f:pppoe('65','PADS','00 2a','00 0c',[T_SVC,T_UNIQ])},
 {from:0,to:1,title:'PPP link negotiation',stack:['Ethernet','PPPoE session','PPP LCP'],w:{l2:true,lan:true,et:['88 64','PPPoE session']},
  say:'Inside the session, PPP negotiates the link, then authenticates (PAP or CHAP), then IPCP hands the router its public IP address.',
  f:pppoe('00','session data','00 2a','00 10',[
   ['PPP protocol','c0 21','LCP (Link Control Protocol)',''],
   ['LCP header','01 01 00 0e','Configure-Request, id 1, 14 bytes',''],
   ['Option: MRU','01 04 05 d4','1492 bytes','Ethernet’s 1500 minus 8 bytes of PPPoE and PPP header. Sites that block the ICMP messages used for path MTU discovery cause the classic “some pages hang” fault on PPPoE lines.'],
   ['Option: magic number','05 06 3e 91 0c a7','random','Detects a looped-back link.']])}],
 quiz:[
 {q:'What is the correct order of PPPoE discovery?',a:['PADI, PADO, PADR, PADS','PADO, PADI, PADS, PADR','PADR, PADS, PADI, PADO','PADS, PADR, PADO, PADI'],why:'Initiation, Offer, Request, Session-confirmation.'},
 {q:'Why is the MTU on a PPPoE connection 1492?',a:['PPPoE and PPP headers take 8 of Ethernet’s 1500 bytes','The provider limits speed','IPv6 requires it','CHAP adds 8 bytes to every packet'],why:'Six bytes of PPPoE header plus two of PPP protocol.'}]},

{id:'wifi',name:'Wi-Fi basics',proto:'802.11',nodes:['Laptop','Access point'],icons:['laptop','ap'],
 goals:['Order the steps of joining a Wi-Fi network: discover, authenticate, associate.','Tell management frames from data frames.','Explain why “open system authentication” is not real authentication.'],
 intro:'Before any encryption, a <strong>Wi-Fi</strong> device has to find a network and associate with it. These management frames are the same for open, WPA2 and WPA3 networks.',
 steps:[
 {from:1,to:0,title:'Beacon',stack:['802.11 management','Beacon'],
  say:'The access point advertises its network about ten times a second.',
  f:mgmt('80 00','Management / Beacon','Type 0 = management, subtype 8.',BC,RTM,RTM).concat([
   ['Timestamp','80 d1 f0 08 00 00 00 00','microseconds since the AP started',''],['Beacon interval','64 00','100 time units (about 102 ms)',''],
   ['Capabilities','11 04','ESS, Privacy','Privacy means encryption is required.'],SSID,RATES,['Channel','03 01 06','channel 6','']])},
 {from:0,to:1,title:'Probe request',stack:['802.11 management','Probe request'],
  say:'Instead of waiting for beacons, the laptop can ask. Probes for remembered network names can reveal where a device has been, which is why modern devices randomize their MAC while scanning.',
  f:mgmt('40 00','Management / Probe request','',BC,PCM,BC).concat([SSID,RATES])},
 {from:1,to:0,title:'Probe response',stack:['802.11 management','Probe response'],
  say:'The access point answers with the same details as a beacon.',
  f:mgmt('50 00','Management / Probe response','',PCM,RTM,RTM).concat([
   ['Timestamp','b4 d3 f0 08 00 00 00 00','microseconds since the AP started',''],['Beacon interval','64 00','100 time units',''],['Capabilities','11 04','ESS, Privacy',''],SSID,RATES,['Channel','03 01 06','channel 6','']])},
 {from:0,to:1,title:'Authentication request',stack:['802.11 management','Authentication'],
  say:'A leftover from the original standard. “Open system” authentication checks nothing; real authentication happens later, in the 4-way handshake or 802.1X. (WPA3 replaces this step with SAE.)',
  f:mgmt('b0 00','Management / Authentication','',RTM,PCM,RTM).concat([['Algorithm','00 00','0 = open system',''],['Sequence','01 00','1',''],['Status','00 00','reserved in a request','']])},
 {from:1,to:0,title:'Authentication response',stack:['802.11 management','Authentication'],
  say:'The access point always says yes.',
  f:mgmt('b0 00','Management / Authentication','',PCM,RTM,RTM).concat([['Algorithm','00 00','0 = open system',''],['Sequence','02 00','2',''],['Status','00 00','success','']])},
 {from:0,to:1,title:'Association request',stack:['802.11 management','Association request'],
  say:'The laptop asks to join and lists what it supports.',
  f:mgmt('00 00','Management / Association request','',RTM,PCM,RTM).concat([['Capabilities','11 04','ESS, Privacy',''],['Listen interval','0a 00','10 beacons','How long the laptop may sleep between checking for buffered traffic.'],SSID,RATES])},
 {from:1,to:0,title:'Association response',stack:['802.11 management','Association response'],
  say:'The laptop is now associated and has an ID. On a secured network no data flows until the 4-way handshake completes: see the WPA3 lesson.',
  f:mgmt('10 00','Management / Association response','',PCM,RTM,RTM).concat([['Capabilities','11 04','ESS, Privacy',''],['Status','00 00','success',''],['Association ID','01 c0','1','Used to tell sleeping clients that traffic is waiting.'],RATES])}],
 quiz:[
 {q:'In what order does a client join a Wi-Fi network?',a:['Probe, authenticate, associate','Associate, probe, authenticate','Authenticate, associate, probe','Beacon, associate, authenticate'],why:'Discovery first, then the legacy authentication exchange, then association.'},
 {q:'What does “open system authentication” verify?',a:['Nothing','The Wi-Fi password','The client’s certificate','The access point’s identity'],why:'It is a formality. Security comes from the handshake that follows.'}]}
);

Object.assign(OV,{
 eth:['Ethernet (IEEE 802.3)','Data link (Layer 2)','None','Copper, fiber','Binary frame, 64 to 1518 bytes','IEEE 802.3; bridging is IEEE 802.1D',[2]],
 ip:['Internet Protocol version 4','Network (Layer 3)','None','Ethernet, Wi-Fi and other links','Binary, 20 to 60 byte header','RFC 791',[3]],
 ipv6:['Internet Protocol version 6','Network (Layer 3)','None','Ethernet, Wi-Fi and other links','Binary, fixed 40-byte header','RFC 8200; Neighbor Discovery is RFC 4861, SLAAC is RFC 4862',[3]],
 icmp:['Internet Control Message Protocol','Network (Layer 3)','None (IP protocol 1)','IP','Binary: type, code, checksum','RFC 792',[3]],
 udp:['User Datagram Protocol','Transport (Layer 4)','None (IP protocol 17)','IP','Binary, 8-byte header','RFC 768',[4]],
 igmp:['Internet Group Management Protocol','Network (Layer 3)','None (IP protocol 2)','IP, TTL 1','Binary, 8 bytes','RFC 2236 (v2), RFC 3376 (v3)',[3]],
 ntp:['Network Time Protocol','Application (Layer 7)','123','UDP','Binary, 48 bytes','RFC 5905; NTS is RFC 8915',[7]],
 bgp:['Border Gateway Protocol','Application (Layer 7)','179','TCP','Binary messages','RFC 4271; RPKI validation is RFC 6811',[7]],
 pppoe:['Point-to-Point Protocol over Ethernet','Data link (Layer 2)','None (EtherTypes 0x8863, 0x8864)','Ethernet','Binary header + tags','RFC 2516',[2]],
 wifi:['Wi-Fi (IEEE 802.11)','Data link (Layer 2)','None','Radio','Binary frames','IEEE 802.11',[2]]
});
Object.assign(WRAP,{bgp:{l4:'tcp',port:179,lan:true}});
Object.assign(ADDR,{ip:[PCI,RTI,WEB],icmp:[PCI,RTI,WEB],udp:[PCI,'c0 00 02 28'],igmp:['c0 a8 01 1e',RTI],ntp:[PCI,'c0 00 02 7c'],bgp:['c6 33 64 01','c6 33 64 02']});
