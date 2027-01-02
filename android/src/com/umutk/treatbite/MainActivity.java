package com.umutk.treatbite;

import android.app.Activity;
import android.content.*;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

/** Hosts the web UI. Games stay in the private files dir (or are read in place through SAF). */
public class MainActivity extends Activity {
    static final String HOST = "treatbite.local", BASE = "https://" + HOST;
    static final int PICK_COPY = 1, PICK_LINK = 2, CHOOSER = 3, EXPORT = 4;
    WebView web; ValueCallback<Uri[]> chooser; OutputStream out; SharedPreferences links; boolean ready; Uri pending, dl;
    final Map<String, FileChannel> open = new HashMap<String, FileChannel>();
    final Map<String, Closeable> keep = new HashMap<String, Closeable>();

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        links = getSharedPreferences("links", 0);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        w.setStatusBarColor(Color.BLACK); w.setNavigationBarColor(Color.BLACK);
        web = new WebView(this) {
            // keep the phone keyboard from covering the whole screen in landscape
            @Override public android.view.inputmethod.InputConnection onCreateInputConnection(android.view.inputmethod.EditorInfo o) {
                android.view.inputmethod.InputConnection c = super.onCreateInputConnection(o);
                o.imeOptions |= android.view.inputmethod.EditorInfo.IME_FLAG_NO_EXTRACT_UI | android.view.inputmethod.EditorInfo.IME_FLAG_NO_FULLSCREEN;
                return c;
            }
        };
        web.setBackgroundColor(Color.BLACK); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
        final android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        root.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        // Keeps content clear of the status bar, gesture bar, cut-out and keyboard on every Android version.
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
                if (immersive) { int b = i.getSystemWindowInsetBottom(); v.setPadding(0, 0, 0, b > v.getHeight() / 5 ? b : 0); return i.consumeSystemWindowInsets(); }
                v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
                return i.consumeSystemWindowInsets();
            }
        });
        if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams a = w.getAttributes(); a.getClass().getField("layoutInDisplayCutoutMode").setInt(a, 1); w.setAttributes(a); } catch (Exception e) { }
        content = root; bars();
        setContentView(root);
        web.addJavascriptInterface(new Bridge(), "TB");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return reply(403, "text/plain", new ByteArrayInputStream(new byte[0]));
                try { return serve(u); }
                catch (FileNotFoundException e) { return reply(404, "text/plain", bytes(String.valueOf(e.getMessage()))); }
                catch (Throwable e) { return reply(500, "text/plain", bytes(String.valueOf(e.getMessage()))); }
            }
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                List<String> m = new ArrayList<String>();
                for (String t : p.getAcceptTypes()) if (t != null && t.contains("/")) for (String x : t.split(",")) m.add(x.trim());
                if (m.size() == 1) i.setType(m.get(0)); else if (m.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, m.toArray(new String[0]));
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(i, CHOOSER); } catch (ActivityNotFoundException e) { chooser.onReceiveValue(null); chooser = null; }
                return true;
            }
        });
        take(getIntent());
        web.loadUrl(BASE + "/index.html");
    }
    View content; boolean immersive, lightBars;
    void bars() {
        int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
        if (immersive) f |= View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
        else if (lightBars) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10; // light navigation bar, API 26
        content.setSystemUiVisibility(f); content.setBackgroundColor(lightBars ? Color.WHITE : Color.BLACK);
        getWindow().setStatusBarColor(lightBars ? Color.WHITE : Color.BLACK); getWindow().setNavigationBarColor(lightBars ? Color.WHITE : Color.BLACK);
        content.requestApplyInsets();
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f && immersive) bars(); }
    void take(Intent i) { if (i != null && Intent.ACTION_VIEW.equals(i.getAction()) && i.getData() != null) { pending = i.getData(); i.setAction(null); } }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); take(i); if (ready) openPending(); }
    void openPending() { if (pending != null) { Uri u = pending; pending = null; importGame(u, true, "opened"); } }

    static InputStream bytes(String s) { return new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8)); }
    static WebResourceResponse reply(int code, String mime, InputStream in) {
        Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-store");
        boolean t = mime.startsWith("text/") || mime.equals("application/json");
        return new WebResourceResponse(mime, t ? "utf-8" : null, code, code == 200 ? "OK" : "Error", h, in);
    }
    WebResourceResponse serve(Uri u) throws Exception {
        String p = u.getPath();
        if (p.startsWith("/g/")) {
            String id = p.substring(3);
            if (id.endsWith("/walk")) return reply(200, "application/json", bytes(walk(id.substring(0, id.length() - 5))));
            if (id.endsWith("/dims")) return reply(200, "application/json", bytes(dims(id.substring(0, id.length() - 5))));
            if (id.endsWith("/thumb")) return thumb(id.substring(0, id.length() - 6), Long.parseLong(u.getQueryParameter("o")), Integer.parseInt(u.getQueryParameter("n")));
            long o = Long.parseLong(u.getQueryParameter("o")); int n = Integer.parseInt(u.getQueryParameter("n"));
            byte[] d = read(channel(id), o, n);
            return reply(200, "application/octet-stream", new ByteArrayInputStream(d));
        }
        if (p.equals("/")) p = "/index.html";
        return reply(200, mime(p), getAssets().open("web" + p));
    }
    static String mime(String p) {
        String e = p.substring(p.lastIndexOf('.') + 1);
        if (e.equals("html")) return "text/html"; if (e.equals("js")) return "text/javascript"; if (e.equals("css")) return "text/css";
        if (e.equals("svg")) return "image/svg+xml"; if (e.equals("png")) return "image/png"; if (e.equals("wasm")) return "application/wasm";
        if (e.equals("webmanifest")) return "application/json"; return "application/octet-stream";
    }

    // ---- games
    File dir() { File d = new File(getFilesDir(), "games"); d.mkdirs(); return d; }
    static void check(String id) { if (!id.matches("[a-z0-9]+")) throw new IllegalArgumentException("id"); }
    synchronized FileChannel channel(String id) throws IOException {
        check(id);
        FileChannel c = open.get(id); if (c != null && c.isOpen()) return c;
        String l = links.getString(id, null);
        if (l != null) {
            ParcelFileDescriptor fd;
            try { fd = getContentResolver().openFileDescriptor(Uri.parse(l), "r"); } catch (SecurityException e) { throw new FileNotFoundException("Dosya izni kalkmış, oyunu yeniden ekle"); }
            if (fd == null) throw new FileNotFoundException("Dosya bulunamadı");
            FileInputStream in = new ParcelFileDescriptor.AutoCloseInputStream(fd); c = in.getChannel(); keep.put(id, in);
        } else { RandomAccessFile f = new RandomAccessFile(new File(dir(), id + ".gblorb"), "r"); c = f.getChannel(); keep.put(id, f); }
        open.put(id, c); return c;
    }
    static byte[] read(FileChannel c, long o, int n) throws IOException {
        n = (int) Math.max(0, Math.min(n, c.size() - o)); ByteBuffer b = ByteBuffer.allocate(n);
        while (b.hasRemaining()) { int k = c.read(b, o + b.position()); if (k < 0) break; }
        return b.array();
    }
    static long u32(byte[] d, int o) { return ((d[o] & 255L) << 24) | ((d[o + 1] & 255) << 16) | ((d[o + 2] & 255) << 8) | (d[o + 3] & 255); }
    static String tag(byte[] d, int o) { return new String(d, o, 4, StandardCharsets.ISO_8859_1); }
    /** Same result as indexBlorb() in blorb.js, done natively because it needs thousands of tiny reads. */
    String walk(String id) throws Exception {
        JSONObject r = new JSONObject();
        try {
            FileChannel c = channel(id); long size = c.size(); byte[] h = read(c, 0, 12); JSONArray res = new JSONArray(), other = new JSONArray();
            r.put("size", size).put("res", res).put("other", other);
            if (tag(h, 0).equals("Glul")) return r.put("blorb", false).put("story", new JSONArray().put(0).put(size)).toString();
            if (!tag(h, 0).equals("FORM") || !tag(h, 8).equals("IFRS")) throw new IOException("Bu dosya .gblorb / .ulx değil");
            long end = Math.min(size, 8 + u32(h, 4)), p = 12; Map<Long, List<Object[]>> at = new HashMap<Long, List<Object[]>>(); boolean story = false;
            while (p + 8 <= end) {
                byte[] k = read(c, p, 8); String t = tag(k, 0); long l = u32(k, 4);
                if (t.equals("RIdx")) {
                    byte[] d = read(c, p + 8, (int) l); int n = (int) u32(d, 0);
                    for (int i = 0; i < n; i++) { int o = 4 + i * 12; long s = u32(d, o + 8); List<Object[]> q = at.get(s); if (q == null) { q = new ArrayList<Object[]>(); at.put(s, q); } q.add(new Object[]{tag(d, o), u32(d, o + 4)}); }
                } else {
                    boolean form = t.equals("FORM"); long off = form ? p : p + 8, len = form ? l + 8 : l; List<Object[]> q = at.get(p);
                    if (q != null) for (Object[] x : q) {
                        if (x[0].equals("Exec")) { if (!t.equals("GLUL")) throw new IOException("Bu blorb Glulx oyunu içermiyor (" + t + ")"); r.put("story", new JSONArray().put(off).put(len)); story = true; }
                        else res.put(new JSONArray().put(x[0]).put(x[1]).put(t).put(off).put(len));
                    } else other.put(new JSONArray().put(t).put(off).put(len));
                }
                p += 8 + l + (l & 1);
            }
            if (!story) throw new IOException("Dosyada oyun (Exec) bulunamadı");
            return r.put("blorb", true).toString();
        } catch (IOException e) { return new JSONObject().put("err", String.valueOf(e.getMessage())).toString(); }
    }
    /** [[number, width, height], ...] of every picture, from the file headers. */
    String dims(String id) throws Exception {
        FileChannel c = channel(id); JSONArray res = new JSONObject(walk(id)).getJSONArray("res"); StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < res.length(); i++) {
            JSONArray r = res.getJSONArray(i); if (!r.getString(0).equals("Pict")) continue;
            long off = r.getLong(3), len = r.getLong(4); int w = 0, h = 0;
            if (r.getString(2).equals("PNG ")) { byte[] d = read(c, off, 24); if (d.length == 24) { w = (int) u32(d, 16); h = (int) u32(d, 20); } }
            else for (int k = 4096; w == 0; k *= 8) {
                byte[] d = read(c, off, (int) Math.min(k, len)); int p = 2;
                while (p + 9 < d.length) { if ((d[p] & 255) != 255) { p++; continue; } int m = d[p + 1] & 255; if (m == 255) { p++; continue; }
                    if (m >= 0xC0 && m <= 0xCF && m != 0xC4 && m != 0xC8 && m != 0xCC) { h = (d[p + 5] & 255) << 8 | d[p + 6] & 255; w = (d[p + 7] & 255) << 8 | d[p + 8] & 255; break; }
                    p += 2 + ((d[p + 2] & 255) << 8 | d[p + 3] & 255); }
                if (k >= len) break;
            }
            if (b.length() > 1) b.append(','); b.append('[').append(r.getLong(1)).append(',').append(w).append(',').append(h).append(']');
        }
        return b.append(']').toString();
    }
    /** Small preview, decoded at reduced size and kept in the cache folder. */
    WebResourceResponse thumb(String id, long o, int n) throws Exception {
        check(id); File d = new File(getCacheDir(), "t/" + id), f = new File(d, o + ".webp");
        if (!f.exists()) {
            byte[] b = read(channel(id), o, n); android.graphics.BitmapFactory.Options q = new android.graphics.BitmapFactory.Options();
            q.inJustDecodeBounds = true; android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, q); q.inJustDecodeBounds = false; q.inSampleSize = 1;
            while (Math.max(q.outWidth, q.outHeight) / (q.inSampleSize * 2) >= 200) q.inSampleSize *= 2;
            android.graphics.Bitmap m = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, q); if (m == null) throw new FileNotFoundException("image");
            d.mkdirs(); File t = new File(d, o + "." + Thread.currentThread().getId()); OutputStream s = new FileOutputStream(t);
            try { m.compress(android.graphics.Bitmap.CompressFormat.WEBP, 75, s); } finally { s.close(); } m.recycle(); t.renameTo(f);
        }
        return reply(200, "image/webp", new FileInputStream(f));
    }
    void emit(final String ev, final JSONObject j) { runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript("onNative(" + JSONObject.quote(ev) + "," + JSONObject.quote(j.toString()) + ")", null); } }); }
    static JSONObject js(Object... kv) { try { JSONObject o = new JSONObject(); for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); return o; } catch (JSONException e) { throw new RuntimeException(e); } }
    void importGame(final Uri u, final boolean copy, final String ev) {
        new Thread(new Runnable() { @Override public void run() {
            String id = Long.toString(System.currentTimeMillis(), 36) + Integer.toString(new Random().nextInt(1296), 36), name = "oyun.gblorb"; long size = -1;
            File f = new File(dir(), id + ".gblorb");
            try {
                Cursor c = getContentResolver().query(u, null, null, null, null);
                if (c != null) try { if (c.moveToFirst()) { int n = c.getColumnIndex(OpenableColumns.DISPLAY_NAME), z = c.getColumnIndex(OpenableColumns.SIZE); if (n >= 0 && c.getString(n) != null) name = c.getString(n); if (z >= 0 && !c.isNull(z)) size = c.getLong(z); } } finally { c.close(); }
                if (!copy) { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); links.edit().putString(id, u.toString()).apply(); size = channel(id).size(); read(channel(id), 0, 12); }
                else {
                    if (size > 0 && getFilesDir().getUsableSpace() < size + (64L << 20)) throw new IOException("Telefonda yeterli boş yer yok");
                    InputStream in = getContentResolver().openInputStream(u); if (in == null) throw new IOException("Dosya açılamadı");
                    try { OutputStream o = new FileOutputStream(f); try {
                        byte[] b = new byte[1 << 20]; long done = 0, last = 0; int k;
                        while ((k = in.read(b)) > 0) { o.write(b, 0, k); done += k; if (size > 0 && done - last > size / 100) { last = done; emit("progress", js("p", (double) done / size)); } }
                        size = done;
                    } finally { o.close(); } } finally { in.close(); }
                }
                emit(ev, js("ok", true, "id", id, "name", name, "size", size, "linked", !copy));
            } catch (Throwable e) { drop(id); emit(ev, js("ok", false, "msg", "Eklenemedi: " + e.getMessage())); }
        } }).start();
    }
    synchronized void drop(String id) {
        check(id); Closeable k = keep.remove(id); open.remove(id); if (k != null) try { k.close(); } catch (IOException e) { }
        String l = links.getString(id, null);
        if (l != null) { links.edit().remove(id).apply(); try { getContentResolver().releasePersistableUriPermission(Uri.parse(l), Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception e) { } }
        new File(dir(), id + ".gblorb").delete();
        File[] t = new File(getCacheDir(), "t/" + id).listFiles(); if (t != null) for (File f : t) f.delete();
    }

    /** Called from JavaScript. */
    class Bridge {
        @JavascriptInterface public void ready() { runOnUiThread(new Runnable() { @Override public void run() { ready = true; openPending(); } }); }
        @JavascriptInterface public void pickGame(final boolean copy) { runOnUiThread(new Runnable() { @Override public void run() {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            try { startActivityForResult(i, copy ? PICK_COPY : PICK_LINK); } catch (ActivityNotFoundException e) { emit("game", js("ok", false, "msg", "Dosya seçici bulunamadı")); }
        } }); }
        @JavascriptInterface public void delGame(String id) { drop(id); }
        /** Turns a game read in place into one kept inside the app. */
        @JavascriptInterface public void copyIn(final String id) { new Thread(new Runnable() { @Override public void run() {
            File f = new File(dir(), id + ".part");
            try {
                FileChannel c = channel(id); long size = c.size(), o = 0, last = 0; if (getFilesDir().getUsableSpace() < size + (64L << 20)) throw new IOException("Telefonda yeterli boş yer yok");
                OutputStream w = new FileOutputStream(f); try { while (o < size) { byte[] b = read(c, o, 1 << 20); if (b.length == 0) break; w.write(b); o += b.length; if (o - last > size / 100) { last = o; emit("progress", js("p", (double) o / size)); } } } finally { w.close(); }
                if (o != size) throw new IOException("Dosya eksik okundu");
                drop(id); if (!f.renameTo(new File(dir(), id + ".gblorb"))) throw new IOException("Yazılamadı"); emit("copied", js("ok", true));
            } catch (Throwable e) { f.delete(); emit("copied", js("ok", false, "msg", String.valueOf(e.getMessage()))); }
        } }).start(); }
        @JavascriptInterface public void expStart(final String name) { runOnUiThread(new Runnable() { @Override public void run() {
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, name);
            try { startActivityForResult(i, EXPORT); } catch (ActivityNotFoundException e) { emit("exp", js("ok", false)); }
        } }); }
        /** Straight into Download/Treat-Bite, no questions. Returns the path, or "" when Android is too old for that. */
        @JavascriptInterface public String expDownload(String name) {
            if (Build.VERSION.SDK_INT < 29) return "";
            try {
                if (out != null) out.close();
                ContentValues v = new ContentValues(); v.put("_display_name", name); v.put("mime_type", "application/octet-stream"); v.put("relative_path", "Download/Treat-Bite"); v.put("is_pending", 1);
                dl = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v); if (dl == null) return "";
                out = new BufferedOutputStream(getContentResolver().openOutputStream(dl, "w"), 1 << 18);
                return "Download/Treat-Bite/" + name;
            } catch (Throwable e) { out = null; dl = null; return ""; }
        }
        @JavascriptInterface public String expB64(String s) { try { out.write(Base64.decode(s, Base64.DEFAULT)); return ""; } catch (Throwable e) { return "Yazılamadı: " + e.getMessage(); } }
        @JavascriptInterface public String expRange(String id, String off, String len) { try { FileChannel c = channel(id); long o = Long.parseLong(off), n = Long.parseLong(len); while (n > 0) { byte[] b = read(c, o, (int) Math.min(n, 1 << 20)); if (b.length == 0) return "Oyun dosyası eksik"; out.write(b); o += b.length; n -= b.length; } return ""; } catch (Throwable e) { return "Yazılamadı: " + e.getMessage(); } }
        @JavascriptInterface public String expEnd() { try { out.close(); out = null; if (dl != null) { ContentValues v = new ContentValues(); v.put("is_pending", 0); getContentResolver().update(dl, v, null, null); dl = null; } return ""; } catch (Throwable e) { return "Yazılamadı: " + e.getMessage(); } }
        @JavascriptInterface public void immersive(final boolean v) { runOnUiThread(new Runnable() { @Override public void run() { immersive = v; MainActivity.this.bars(); } }); }
        @JavascriptInterface public void bars(final boolean light) { runOnUiThread(new Runnable() { @Override public void run() { lightBars = light; MainActivity.this.bars(); } }); }
        @JavascriptInterface public void rotate() { runOnUiThread(new Runnable() { @Override public void run() {
            boolean land = getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
            setRequestedOrientation(land ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            new Handler().postDelayed(new Runnable() { @Override public void run() { if (android.provider.Settings.System.getInt(getContentResolver(), "accelerometer_rotation", 0) == 1) setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED); } }, 4000);
        } }); }
        @JavascriptInterface public void ime(final boolean v) { runOnUiThread(new Runnable() { @Override public void run() {
            android.view.inputmethod.InputMethodManager m = (android.view.inputmethod.InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
            if (v) { web.requestFocus(); m.showSoftInput(web, 0); } else m.hideSoftInputFromWindow(web.getWindowToken(), 0);
        } }); }
        @JavascriptInterface public void secure(final boolean v) { runOnUiThread(new Runnable() { @Override public void run() { if (v) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE); } }); }
        @JavascriptInterface public void keepOn(final boolean v) { runOnUiThread(new Runnable() { @Override public void run() { web.setKeepScreenOn(v);
            Intent i = new Intent(MainActivity.this, KeepService.class);
            try { if (!v) stopService(i); else if (Build.VERSION.SDK_INT >= 26) Context.class.getMethod("startForegroundService", Intent.class).invoke(MainActivity.this, i); else startService(i); } catch (Exception e) { }
            try { WebView.class.getMethod("setRendererPriorityPolicy", int.class, boolean.class).invoke(web, 2, false); } catch (Exception e) { }
        } }); }
    }
    @Override protected void onActivityResult(int q, int r, Intent d) {
        Uri u = r == RESULT_OK && d != null ? d.getData() : null;
        if (q == PICK_COPY || q == PICK_LINK) { if (u == null) emit("game", js("ok", false)); else importGame(u, q == PICK_COPY, "game"); }
        else if (q == EXPORT) { try { if (out != null) out.close(); out = u == null ? null : new BufferedOutputStream(getContentResolver().openOutputStream(u, "w"), 1 << 18); } catch (Throwable e) { out = null; } emit("exp", js("ok", out != null)); }
        else if (q == CHOOSER && chooser != null) {
            Uri[] a = null;
            if (r == RESULT_OK && d != null) { ClipData c = d.getClipData(); if (c != null) { a = new Uri[c.getItemCount()]; for (int i = 0; i < a.length; i++) a[i] = c.getItemAt(i).getUri(); } else if (u != null) a = new Uri[]{u}; }
            chooser.onReceiveValue(a); chooser = null;
        }
    }
    @Override public void onBackPressed() { web.evaluateJavascript("window.tbBack?tbBack():'0'", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (v == null || v.contains("0") || v.equals("null")) moveTaskToBack(true); } }); }
    @Override protected void onDestroy() { super.onDestroy(); web.destroy(); }
}
