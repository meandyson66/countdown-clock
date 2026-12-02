package com.meandyson.macaurecommend;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.IOException;

public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_URL = "https://" + APP_HOST + "/app.html";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!APP_HOST.equals(url.getHost())) return null;
                String path = url.getPath();
                if (path == null) return null;
                String mimeType;
                switch (path) {
                    case "/app.html": mimeType = "text/html"; break;
                    case "/app.css": mimeType = "text/css"; break;
                    case "/engine.js": mimeType = "text/javascript"; break;
                    default: return null;
                }
                try {
                    return new WebResourceResponse(mimeType, "UTF-8", getAssets().open(path.substring(1)));
                } catch (IOException ex) {
                    return null;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (APP_HOST.equals(url.getHost())) return false;
                if ("https".equals(url.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (ActivityNotFoundException ex) {
                        Toast.makeText(MainActivity.this, "找不到浏览器", Toast.LENGTH_LONG).show();
                    }
                }
                return true;
            }
        });
        setContentView(webView);
        webView.loadUrl(APP_URL);
    }
}
