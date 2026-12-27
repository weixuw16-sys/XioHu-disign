package com.xiohu.littleuniverse;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.net.*;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "BoboRoom")
public final class BoboRoomPlugin extends Plugin {
    private Room room;

    // Only the game bundle is served to the second player. No other app assets
    // (including the private space, configuration and credentials) are exposed.
    private byte[] asset(String path) throws IOException {
        try (InputStream in = getContext().getAssets().open("public/" + path);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    private byte[] guestPage() throws IOException {
        String page = new String(asset("games.html"), StandardCharsets.UTF_8)
            .replace("<body data-universe>", "<body>")
            .replace("<link rel=\"manifest\" href=\"./love-app.webmanifest\">", "")
            .replace(" <a href=\"./couple-space.html\">回小宇宙</a>", "")
            .replace("<link rel=\"stylesheet\" href=\"./css/bobo.css\">",
                "<style>" + new String(asset("css/bobo.css"), StandardCharsets.UTF_8) + "</style>");
        Matcher scripts = Pattern.compile("<script src=\"\\./(js/bobo/[a-z0-9-]+\\.js)\"></script>").matcher(page);
        ByteArrayOutputStream html = new ByteArrayOutputStream(5000000);
        int start = 0;
        while (scripts.find()) {
            html.write((page.substring(start, scripts.start()) + "<script>").getBytes(StandardCharsets.UTF_8));
            html.write(asset(scripts.group(1)));
            html.write("</script>".getBytes(StandardCharsets.UTF_8));
            start = scripts.end();
        }
        if (start == 0) throw new IOException("Missing game scripts");
        html.write(page.substring(start).getBytes(StandardCharsets.UTF_8));
        return html.toByteArray();
    }

    private InetAddress lan()throws Exception{
    ConnectivityManager cm=(ConnectivityManager)getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
    for(Network net:cm.getAllNetworks()){
      NetworkCapabilities caps=cm.getNetworkCapabilities(net);LinkProperties props=cm.getLinkProperties(net);
      if(caps==null||props==null||!caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI))continue;
      for(LinkAddress l:props.getLinkAddresses())if(l.getAddress() instanceof Inet4Address&&l.getAddress().isSiteLocalAddress())return l.getAddress();
    }
    throw new IOException();
 }

    @PluginMethod
    public synchronized void host(PluginCall call) {
        try {
            if (room == null) room = new Room(lan(), guestPage());
            JSONObject result = new JSObject();
            result.put("invite", room.invite());
            call.resolve((JSObject) result);
        } catch (Exception error) {
            shutdown();
            call.reject("Wi-Fi unavailable");
        }
    }

    @PluginMethod
    public synchronized void exchange(PluginCall call) {
        try {
            JSONObject result = new JSObject();
            result.put("ready", room != null);
            result.put("online", room != null && room.online());
            JSONArray commands = new JSONArray();
            if (room != null) {
                String state = call.getString("state");
                if (state != null && !state.isEmpty() && state.length() < 500000) room.publish(state);
                for (int i = 0; i < 5; i++) {
                    String line = room.poll();
                    if (line.isEmpty()) break;
                    commands.put(line);
                }
            }
            result.put("commands", commands);
            call.resolve((JSObject) result);
        } catch (Exception error) {
            call.reject("Unable to exchange island state");
        }
    }

    @PluginMethod
    public void copy(PluginCall call) {
        try {
            ClipboardManager clipboard = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            clipboard.setPrimaryClip(ClipData.newPlainText("啵啵岛", call.getString("value")));
            call.resolve();
        } catch (Exception error) {
            call.reject("Clipboard unavailable");
        }
    }

    private synchronized void shutdown() {
        if (room != null) room.close();
        room = null;
    }

    @PluginMethod
    public void stop(PluginCall call) {
        shutdown();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        shutdown();
        super.handleOnDestroy();
    }
}
