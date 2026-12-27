package com.xiohu.littleuniverse;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;

// Local Wi-Fi only. The phone running the island owns all mutations.
public final class Room implements Closeable {
 private final byte[] game;
 private final SecureRandom rng=new SecureRandom();
 private final String pin;
 private final ServerSocket listener;
 private final ExecutorService workers=new ThreadPoolExecutor(3,5,10,TimeUnit.SECONDS,new ArrayBlockingQueue<Runnable>(12));
 private final ArrayBlockingQueue<String> queue=new ArrayBlockingQueue<>(30);
 private static class Snapshot {
  final long rev;
  final byte[] payload;
  Snapshot(long n,String data){rev=n;payload=(n+"\n"+data).getBytes(StandardCharsets.UTF_8);}
 }
 private volatile Snapshot last;
 private long revision;
 private volatile String ticket="";
 private volatile long heartbeat;
 private long gate;
 private int failed=0;
 public final String url;
 public Room(InetAddress address,byte[] html) throws IOException {
  game=html;
  pin=String.format(Locale.US,"%06d",rng.nextInt(1000000));
  listener=new ServerSocket(0,8,address);
  url="http://"+address.getHostAddress()+":"+listener.getLocalPort();
  new Thread(()->{while(!listener.isClosed())try{
    Socket sock=listener.accept();sock.setSoTimeout(4500);
    try{workers.execute(()->handle(sock));}catch(RejectedExecutionException ex){sock.close();}
  }catch(IOException ex){break;}},"Island-LAN").start();
 }
 public String invite(){return url+"|"+pin;}
 public synchronized void publish(String state){last=new Snapshot(++revision,state);}
 public String poll(){String q=queue.poll();return q==null?"":q;}
 public boolean online(){return !ticket.isEmpty()&&System.currentTimeMillis()-heartbeat<15000;}
 private static String line(InputStream in) throws IOException {
  StringBuilder text=new StringBuilder();
  for(int i=0;i<2048;i++){int x=in.read();if(x<0)throw new EOFException();if(x==10)return text.toString();if(x!=13)text.append((char)x);}
  throw new IOException();
 }
 private static void send(OutputStream out,int code,String type,byte[] payload)throws IOException{
  String hdr="HTTP/1.1 "+code+" "+(code==200?"OK":"Error")+"\r\nCache-Control: no-store\r\nX-Island-Time: "+System.currentTimeMillis()+"\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nContent-Type: "+type+"; charset=utf-8\r\nContent-Length: "+payload.length+"\r\n\r\n";
  out.write(hdr.getBytes(StandardCharsets.US_ASCII));out.write(payload);out.flush();
 }
 private static void answer(OutputStream out,int code,String msg)throws IOException{send(out,code,"text/plain",msg.getBytes(StandardCharsets.UTF_8));}
 private synchronized String join(String body){
  long now=System.currentTimeMillis();
  if(now<gate)return "slow";
  if(!pin.equals(body)){
    if(++failed>=6){gate=now+30000;failed=0;}return "wrong";
  }
  if(online())return "busy";
  if(last==null)return "wait";
  ticket=UUID.randomUUID().toString();queue.clear();heartbeat=now;return ticket;
 }
 private void handle(Socket sock){
  try(Socket s=sock; InputStream in=new BufferedInputStream(s.getInputStream());OutputStream out=new BufferedOutputStream(s.getOutputStream())){
   String[] head=line(in).split(" ");if(head.length<2)return;
   String token="",origin="",host="";int len=0;
   for(int n=0;;n++){
     String header=line(in);if(header.isEmpty())break;if(n>48)return;
     int idx=header.indexOf(':');if(idx<0)return;
     String name=header.substring(0,idx).toLowerCase(Locale.ROOT),v=header.substring(idx+1).trim();
     if(name.equals("content-length"))len=Integer.parseInt(v);
     if(name.equals("x-room"))token=v;
     if(name.equals("host"))host=v;
     if(name.equals("origin"))origin=v;
   }
   if(!url.equals("http://"+host)||(!origin.isEmpty()&&!origin.equals(url))){answer(out,403,"origin");return;}
   String path=head[1];
   if("GET".equals(head[0])&&path.equals("/")){send(out,200,"text/html",game);return;}
   if(!"POST".equals(head[0])||len<0||len>4096){answer(out,404,"invalid");return;}
   byte[] body=new byte[len];new DataInputStream(in).readFully(body);
   String text=new String(body,StandardCharsets.UTF_8);
   if(path.equals("/join")){String t=join(text);answer(out,t.length()==36?200:409,t);return;}
   if(ticket.isEmpty()||!ticket.equals(token)){answer(out,403,"expired");return;}
   heartbeat=System.currentTimeMillis();
   if(path.equals("/leave")){ticket="";queue.clear();answer(out,200,"ok");return;}
   if(path.equals("/act")){boolean ok=queue.offer(text);answer(out,ok?200:429,ok?"ok":"busy");return;}
   if(path.equals("/sync")){
    Snapshot data=last;
    if(data==null||Long.toString(data.rev).equals(text)){answer(out,200,"");return;}
    send(out,200,"text/plain",data.payload);return;
   }
   answer(out,404,"unknown");
  }catch(Exception ignored){}
 }
 public void close(){try{listener.close();}catch(IOException ignored){}workers.shutdownNow();queue.clear();ticket="";}
}
