package space.legend404.app;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Set;

/** Shows the management system website full screen, with a splash and a "no internet" screen. */
public class MainActivity extends Activity {
    private static final int PICK_FILE = 1;
    private static final Uri HOME = Uri.parse(BuildConfig.HOME_URL);
    private static final Set<String> EXTERNAL_SCHEMES = Set.of("http", "https", "tg", "tel", "mailto");
    private static final String CLOSE_DIALOG_JS =
            "(()=>{if(!document.querySelector('[role=dialog]'))return false;"
                    + "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true})()";

    private WebView web;
    private View splash;
    private View offline;
    private Button retry;
    private ConnectivityManager network;
    private ValueCallback<Uri[]> fileCallback;
    private boolean online;
    private boolean loadFailed;

    private final Runnable showOffline = () -> showMessage(R.string.offline_title, R.string.offline_text);

    private final ConnectivityManager.NetworkCallback networkCallback = new ConnectivityManager.NetworkCallback() {
        @Override
        public void onAvailable(Network n) {
            runOnUiThread(() -> {
                online = true;
                web.removeCallbacks(showOffline);
                if (loadFailed) reload();
                else offline.setVisibility(View.GONE); // the page is still there, with anything typed in it
            });
        }

        @Override
        public void onLost(Network n) {
            runOnUiThread(() -> {
                online = false;
                // Switching between Wi-Fi and mobile data drops the network for a moment.
                web.postDelayed(showOffline, 1500);
            });
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.main);
        web = findViewById(R.id.web);
        splash = findViewById(R.id.splash);
        offline = findViewById(R.id.offline);
        retry = findViewById(R.id.retry);
        retry.setOnClickListener(v -> reload());

        if (Build.VERSION.SDK_INT >= 30) {
            // Keep the page clear of the system bars, the notch and the keyboard.
            getWindow().setDecorFitsSystemWindows(false);
            findViewById(R.id.root).setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString() + " 404LegendApp/" + BuildConfig.VERSION_NAME);
        web.setBackgroundColor(getColor(R.color.background));
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener((url, agent, disposition, mime, size) -> download(url, agent, disposition, mime));

        network = getSystemService(ConnectivityManager.class);
        online = network.getActiveNetwork() != null;
        network.registerDefaultNetworkCallback(networkCallback);
        web.loadUrl(BuildConfig.HOME_URL);
    }

    private void showMessage(int title, int text) {
        ((TextView) findViewById(R.id.offline_title)).setText(title);
        ((TextView) findViewById(R.id.offline_text)).setText(text);
        retry.setText(R.string.retry);
        retry.setEnabled(true);
        offline.setVisibility(View.VISIBLE);
        splash.setVisibility(View.GONE);
    }

    private void reload() {
        if (!loadFailed) {
            // Only the connection dropped; reloading would wipe a half-filled form.
            if (online) offline.setVisibility(View.GONE);
            return;
        }
        loadFailed = false;
        retry.setText(R.string.retrying);
        retry.setEnabled(false);
        web.reload();
    }

    private static boolean isOurs(Uri url) {
        return HOME.getScheme().equals(url.getScheme()) && HOME.getAuthority().equals(url.getAuthority());
    }

    private void openOutside(Uri url) {
        if (!EXTERNAL_SCHEMES.contains(url.getScheme())) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_app, Toast.LENGTH_LONG).show();
        }
    }

    private void download(String url, String agent, String disposition, String mime) {
        Uri uri = Uri.parse(url);
        if (!isOurs(uri)) { // never send our session cookie to another site
            openOutside(uri);
            return;
        }
        if (Build.VERSION.SDK_INT < 29
                && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, 0);
            Toast.makeText(this, R.string.download_again, Toast.LENGTH_LONG).show();
            return;
        }
        String name = URLUtil.guessFileName(url, disposition, mime);
        getSystemService(DownloadManager.class).enqueue(new DownloadManager.Request(uri)
                .addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url))
                .addRequestHeader("User-Agent", agent)
                .setMimeType(mime)
                .setTitle(name)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name));
        Toast.makeText(this, R.string.downloading, Toast.LENGTH_LONG).show();
    }

    @Override
    public void onBackPressed() {
        if (offline.getVisibility() == View.VISIBLE) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript(CLOSE_DIALOG_JS, closed -> {
            if ("true".equals(closed)) return;
            if (web.canGoBack()) web.goBack();
            else moveTaskToBack(true);
        });
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != PICK_FILE || fileCallback == null) return;
        fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        fileCallback = null;
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush(); // stay signed in if the system kills the app
    }

    @Override
    protected void onDestroy() {
        network.unregisterNetworkCallback(networkCallback);
        web.removeCallbacks(showOffline);
        web.destroy();
        super.onDestroy();
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame() || isOurs(request.getUrl())) return false;
            openOutside(request.getUrl());
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            loadFailed = true;
            if (online) showMessage(R.string.unreachable_title, R.string.unreachable_text);
            else showOffline.run();
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            reveal();
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            reveal();
        }

        private void reveal() {
            if (loadFailed) return;
            splash.setVisibility(View.GONE);
            if (online) offline.setVisibility(View.GONE);
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // the page's process died (usually low memory): start again instead of crashing
            return true;
        }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            // Any type: the page's list mixes extensions the picker does not understand, and the server checks it.
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try {
                startActivityForResult(pick, PICK_FILE);
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                Toast.makeText(MainActivity.this, R.string.no_app, Toast.LENGTH_LONG).show();
                return false;
            }
            return true;
        }
    }
}
