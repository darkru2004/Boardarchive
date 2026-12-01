package kr.boardarchive.app;

// 보드 아카이브 안드로이드 앱 = 웹 껍데기. 내용은 https://darkru2004.github.io/Boardarchive/ 를 그대로 연다
// (웹을 고치면 APK를 다시 만들지 않아도 반영, 한 번 연 뒤에는 서비스 워커로 오프라인 실행).
// 웹에 없는 것만 여기서 대신 한다: 파일 고르기(여러 개), 파일 저장(백업·자산 JSON), 카메라(QR), 화면 꺼짐 방지, 뒤로 가기.

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public final class MainActivity extends Activity {
    private static final String URL = "https://darkru2004.github.io/Boardarchive/";
    private static final String HOST = "darkru2004.github.io";
    private static final String PATH = "/Boardarchive/";
    private static final int PICK = 1;
    private static final int SAVE = 2;
    private static final int CAMERA = 3;
    private static final long MAX_SAVE = 300L * 1024 * 1024;

    private WebView web;
    private ValueCallback<Uri[]> filePicker;
    private PermissionRequest pendingCamera;
    private boolean showingError;

    // 저장 중인 파일(웹이 조각으로 보내 준 것을 임시 파일에 모았다가 사용자가 고른 곳에 쓴다)
    private File saveTemp;
    private FileOutputStream saveOut;
    private String saveName;
    private String saveMime;
    private long saveSize;
    private boolean saveDialogOpen;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "BoardArchiveApk");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!request.isForMainFrame() || isArchive(u)) return false;
                // 아카이브 밖 주소(인터넷 링크)는 브라우저로
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (!isArchive(Uri.parse(url)) || showingError) return;
                view.evaluateJavascript(SAVE_HOOK, null);
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showLoadError();
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 500) showLoadError();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // QR 읽기용 카메라: 아카이브 주소의 요청만, 사용자가 앱 권한을 허용했을 때만
            @Override public void onPermissionRequest(final PermissionRequest request) {
                boolean video = false, other = false;
                for (String r : request.getResources()) {
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) video = true; else other = true;
                }
                if (!video || other || !isArchiveOrigin(request.getOrigin())) { request.deny(); return; }
                if (checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    if (pendingCamera != null) pendingCamera.deny();
                    pendingCamera = request;
                    requestPermissions(new String[]{android.Manifest.permission.CAMERA}, CAMERA);
                }
            }

            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingCamera == request) pendingCamera = null;
            }

            // 파일 고르기: 그림·소리·JSON·zip·글꼴 등 무엇이든, 여러 개 가능
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams options) {
                if (filePicker != null) filePicker.onReceiveValue(null);
                filePicker = callback;
                boolean images = options.getAcceptTypes().length > 0;
                for (String t : options.getAcceptTypes()) images &= t.startsWith("image/");
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(images ? "image/*" : "*/*");
                if (options.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(intent, PICK); }
                catch (Exception e) {
                    filePicker = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "파일 선택 화면을 열 수 없어요.", Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });
        if (state != null) web.restoreState(state); else web.loadUrl(URL);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private static boolean isArchive(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost())
            && (u.getPort() == -1 || u.getPort() == 443) && u.getPath() != null && u.getPath().startsWith(PATH);
    }

    private static boolean isArchiveOrigin(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && (u.getPort() == -1 || u.getPort() == 443);
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != CAMERA || pendingCamera == null) return;
        PermissionRequest r = pendingCamera;
        pendingCamera = null;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else { r.deny(); Toast.makeText(this, "카메라 권한이 없어서 QR을 읽을 수 없어요. 방 번호로 연결해 주세요.", Toast.LENGTH_LONG).show(); }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    private void showLoadError() {
        if (showingError || isFinishing()) return;
        showingError = true;
        new AlertDialog.Builder(this).setTitle("보드 아카이브를 열 수 없어요")
            .setMessage("처음 한 번은 인터넷이 필요해요. 연결을 확인한 뒤 다시 시도해 주세요.")
            .setPositiveButton("다시 시도", (d, w) -> { showingError = false; web.loadUrl(URL); })
            .setNegativeButton("닫기", (d, w) -> finish())
            .setCancelable(false).show();
    }

    // ---------- 파일 저장: 웹의 <a download href="blob:…">를 가로채 조각으로 받는다 ----------
    private static final String SAVE_HOOK = "(()=>{if(window.__baApkSave)return;window.__baApkSave=true;"
        + "const B=window.BoardArchiveApk;if(!B)return;"
        + "async function save(a){try{const blob=await (await fetch(a.href)).blob();"
        + "if(!B.begin(String(a.download||'boardarchive-file'),blob.type||'application/octet-stream',blob.size)){alert('다른 파일을 저장하는 중이에요. 잠시 뒤 다시 해 주세요.');return;}"
        + "const step=3*262144;for(let i=0;i<blob.size;i+=step){const u=new Uint8Array(await blob.slice(i,i+step).arrayBuffer());let s='';"
        + "for(let j=0;j<u.length;j+=32768)s+=String.fromCharCode.apply(null,u.subarray(j,j+32768));if(!B.chunk(btoa(s))){alert('파일이 너무 커요.');return;}}"
        + "B.end();}catch(e){alert('파일을 저장하지 못했어요.');try{B.cancel();}catch{}}}"
        + "const ok=a=>a&&a.download&&typeof a.href==='string'&&(a.href.startsWith('blob:')||a.href.startsWith('data:'));"
        + "document.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[download]');if(ok(a)){e.preventDefault();save(a);}},true);"
        + "const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(ok(this)&&!this.isConnected){save(this);return;}return c.call(this);};"
        + "})()";

    final class Bridge {
        @JavascriptInterface public boolean begin(String name, String mime, double size) {
            synchronized (MainActivity.this) {
                if (saveOut != null || saveDialogOpen || size > MAX_SAVE) return false;
                try {
                    String clean = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
                    saveName = clean.isEmpty() ? "boardarchive-file" : (clean.length() > 120 ? clean.substring(0, 120) : clean);
                    saveMime = mime == null || mime.isEmpty() ? "application/octet-stream" : mime;
                    saveTemp = File.createTempFile("save", ".bin", getCacheDir());
                    saveOut = new FileOutputStream(saveTemp);
                    saveSize = 0;
                    return true;
                } catch (Exception e) { cleanupSave(); return false; }
            }
        }

        @JavascriptInterface public boolean chunk(String b64) {
            synchronized (MainActivity.this) {
                if (saveOut == null) return false;
                try {
                    byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                    saveSize += bytes.length;
                    if (saveSize > MAX_SAVE) { cleanupSave(); return false; }
                    saveOut.write(bytes);
                    return true;
                } catch (Exception e) { cleanupSave(); return false; }
            }
        }

        @JavascriptInterface public void end() {
            synchronized (MainActivity.this) {
                if (saveOut == null) return;
                try { saveOut.close(); } catch (Exception ignored) {}
                saveOut = null;
                saveDialogOpen = true;
            }
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(saveMime).putExtra(Intent.EXTRA_TITLE, saveName);
                try { startActivityForResult(intent, SAVE); }
                catch (Exception e) { cleanupSave(); Toast.makeText(MainActivity.this, "저장 화면을 열지 못했어요.", Toast.LENGTH_LONG).show(); }
            });
        }

        @JavascriptInterface public void cancel() {
            synchronized (MainActivity.this) { if (!saveDialogOpen) cleanupSave(); }
        }
    }

    private synchronized void cleanupSave() {
        if (saveOut != null) { try { saveOut.close(); } catch (Exception ignored) {} }
        saveOut = null;
        if (saveTemp != null) saveTemp.delete();
        saveTemp = null;
        saveDialogOpen = false;
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK && filePicker != null) {
            ValueCallback<Uri[]> cb = filePicker;
            filePicker = null;
            Uri[] uris = null;
            if (result == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null && clip.getItemCount() > 0) {
                    uris = new Uri[clip.getItemCount()];
                    for (int i = 0; i < uris.length; i++) uris[i] = clip.getItemAt(i).getUri();
                } else if (data.getData() != null) uris = new Uri[]{data.getData()};
            }
            cb.onReceiveValue(uris);
            return;
        }
        if (request == SAVE) {
            File temp = saveTemp;
            if (result == RESULT_OK && data != null && data.getData() != null && temp != null) {
                try (InputStream in = new FileInputStream(temp); OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    if (out == null) throw new java.io.IOException("no output");
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    Toast.makeText(this, "저장했어요.", Toast.LENGTH_SHORT).show();
                } catch (Exception e) {
                    Toast.makeText(this, "저장하지 못했어요.", Toast.LENGTH_LONG).show();
                }
            }
            cleanupSave();
        }
    }
}
