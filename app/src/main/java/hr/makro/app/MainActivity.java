package hr.makro.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import com.google.android.gms.common.moduleinstall.ModuleInstall;
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanner;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;

/**
 * Makro: cijelo sučelje je web aplikacija u assets/www, prikazana u WebViewu.
 * Ova klasa daje joj skener barkoda (Google Code Scanner), kameru, mrežne zahtjeve (Open Food Facts, AI),
 * spremanje i otvaranje datoteka te tipku natrag.
 */
public class MainActivity extends Activity {
    private static final String START_URL = "https://appassets.androidplatform.net/assets/www/index.html";
    private static final int REQ_SAVE = 41;
    private static final int REQ_OPEN = 42;
    private static final int REQ_CAM = 43;
    private static final int REQ_GAL = 44;
    private static final int MAX_SIDE = 1280;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSave;
    private File photoFile;
    /** Najdulja stranica i JPEG kvaliteta za trenutnu fotografiju (obrok manje, deklaracija oštrije). */
    private volatile int photoMax = MAX_SIDE;
    private volatile int photoQuality = 82;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0D0E10);
        setContentView(web);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setTextZoom(100);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Odaberi datoteku"), REQ_OPEN);
                    return true;
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
            }
        });

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.loadUrl(START_URL);

        // Unaprijed preuzmi modul skenera, da prvo skeniranje radi odmah.
        try {
            ModuleInstall.getClient(this).installModules(
                    ModuleInstallRequest.newBuilder().addApi(GmsBarcodeScanning.getClient(this)).build());
        } catch (Exception ignored) {
        }
    }

    private static String q(Object o) {
        if (o == null) return "null";
        if (o instanceof Boolean) return o.toString();
        return JSONObject.quote(o.toString());
    }

    private void js(final String fn, final Object a, final Object b) {
        final String code = "window." + fn + " && window." + fn + "(" + q(a) + "," + q(b) + ")";
        web.post(() -> web.evaluateJavascript(code, null));
    }

    class Bridge {
        @JavascriptInterface
        public void scanBarcode() {
            runOnUiThread(() -> {
                GmsBarcodeScannerOptions options = new GmsBarcodeScannerOptions.Builder()
                        .setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8,
                                Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E, Barcode.FORMAT_CODE_128)
                        .build();
                GmsBarcodeScanner scanner = GmsBarcodeScanning.getClient(MainActivity.this, options);
                scanner.startScan()
                        .addOnSuccessListener(barcode -> js("__onBarcode", barcode.getRawValue(), null))
                        .addOnCanceledListener(() -> js("__onBarcode", null, null))
                        .addOnFailureListener(e -> js("__onBarcode", null,
                                e.getMessage() != null ? e.getMessage() : "nepoznata greška"));
            });
        }

        @JavascriptInterface
        public void saveFile(final String name, final String mime, final String data) {
            runOnUiThread(() -> {
                pendingSave = data;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                try {
                    startActivityForResult(i, REQ_SAVE);
                } catch (Exception e) {
                    pendingSave = null;
                    js("__onSaved", false, e.getMessage());
                }
            });
        }

        @JavascriptInterface
        public String appVersion() {
            return BuildConfig.VERSION_NAME;
        }

        /** Mrežni zahtjev izvan WebViewa (bez CORS ograničenja). Odgovor ide u window.__onHttp(id, status, tijelo). */
        @JavascriptInterface
        public void http(final String id, final String method, final String url, final String headersJson, final String body) {
            new Thread(() -> {
                int status = 0;
                String resp;
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod(method);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(120000);
                    c.setRequestProperty("User-Agent", "Makro/" + BuildConfig.VERSION_NAME + " (Android; osobna aplikacija)");
                    JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                    Iterator<String> it = h.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        c.setRequestProperty(k, h.getString(k));
                    }
                    if (body != null && !body.isEmpty()) {
                        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                        c.setDoOutput(true);
                        c.setFixedLengthStreamingMode(bytes.length);
                        try (OutputStream os = c.getOutputStream()) {
                            os.write(bytes);
                        }
                    }
                    status = c.getResponseCode();
                    InputStream is = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    resp = is == null ? "" : readAll(is);
                } catch (Exception e) {
                    status = 0;
                    resp = e.getClass().getSimpleName() + ": " + e.getMessage();
                } finally {
                    if (c != null) c.disconnect();
                }
                final String code = "window.__onHttp && window.__onHttp(" + q(id) + "," + status + "," + q(resp) + ")";
                web.post(() -> web.evaluateJavascript(code, null));
            }).start();
        }

        /**
         * Fotografija kamerom ili iz galerije; smanjena JPEG slika u base64 ide u window.__onPhoto(b64, greška).
         * source je "camera" ili "gallery", po želji s najduljom stranicom u pikselima, npr. "camera:1024".
         */
        @JavascriptInterface
        public void photo(final String spec) {
            String src = spec == null ? "camera" : spec;
            int max = MAX_SIDE;
            int c = src.indexOf(':');
            if (c > 0) {
                try {
                    max = Math.max(512, Math.min(2048, Integer.parseInt(src.substring(c + 1).trim())));
                } catch (NumberFormatException ignored) {
                }
                src = src.substring(0, c);
            }
            photoMax = max;
            photoQuality = max <= 1100 ? 78 : 85;
            final String source = src;
            runOnUiThread(() -> {
                try {
                    if ("camera".equals(source)) {
                        File dir = new File(getCacheDir(), "photos");
                        if (!dir.exists() && !dir.mkdirs()) throw new Exception("nema mjesta za sliku");
                        photoFile = new File(dir, "foto.jpg");
                        if (photoFile.exists()) photoFile.delete();
                        Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", photoFile);
                        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        i.putExtra(MediaStore.EXTRA_OUTPUT, uri);
                        i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(i, REQ_CAM);
                    } else {
                        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("image/*");
                        startActivityForResult(Intent.createChooser(i, "Odaberi sliku"), REQ_GAL);
                    }
                } catch (Exception e) {
                    js("__onPhoto", null, "Kamera nije dostupna: " + e.getMessage());
                }
            });
        }
    }

    private static String readAll(InputStream is) throws Exception {
        try (InputStream in = is; ByteArrayOutputStream bo = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            return new String(bo.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private InputStream openImage(Uri uri, File file) throws Exception {
        return file != null ? new FileInputStream(file) : getContentResolver().openInputStream(uri);
    }

    private void processPhoto(final Uri uri, final File file) {
        new Thread(() -> {
            try {
                BitmapFactory.Options bounds = new BitmapFactory.Options();
                bounds.inJustDecodeBounds = true;
                try (InputStream is = openImage(uri, file)) {
                    BitmapFactory.decodeStream(is, null, bounds);
                }
                final int maxSide = photoMax, quality = photoQuality;
                int longest = Math.max(bounds.outWidth, bounds.outHeight);
                int sample = 1;
                while (longest / (sample * 2) >= maxSide) sample *= 2;
                BitmapFactory.Options opts = new BitmapFactory.Options();
                opts.inSampleSize = sample;
                Bitmap bmp;
                try (InputStream is = openImage(uri, file)) {
                    bmp = BitmapFactory.decodeStream(is, null, opts);
                }
                if (bmp == null) throw new Exception("slika se ne može pročitati");
                int rotation = 0;
                try (InputStream is = openImage(uri, file)) {
                    int o = new ExifInterface(is).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                    if (o == ExifInterface.ORIENTATION_ROTATE_90) rotation = 90;
                    else if (o == ExifInterface.ORIENTATION_ROTATE_180) rotation = 180;
                    else if (o == ExifInterface.ORIENTATION_ROTATE_270) rotation = 270;
                } catch (Exception ignored) {
                }
                float scale = Math.min(1f, (float) maxSide / Math.max(bmp.getWidth(), bmp.getHeight()));
                Matrix m = new Matrix();
                m.postScale(scale, scale);
                if (rotation != 0) m.postRotate(rotation);
                Bitmap out = Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                out.compress(Bitmap.CompressFormat.JPEG, quality, bo);
                js("__onPhoto", Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP), null);
            } catch (Exception e) {
                js("__onPhoto", null, "Slika nije obrađena: " + e.getMessage());
            }
        }).start();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_OPEN) {
            if (fileCallback != null) {
                Uri[] result = null;
                if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                    result = new Uri[]{data.getData()};
                }
                fileCallback.onReceiveValue(result);
                fileCallback = null;
            }
        } else if (requestCode == REQ_CAM) {
            if (resultCode == RESULT_OK && photoFile != null && photoFile.length() > 0) processPhoto(null, photoFile);
            else js("__onPhoto", null, null);
        } else if (requestCode == REQ_GAL) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) processPhoto(data.getData(), null);
            else js("__onPhoto", null, null);
        } else if (requestCode == REQ_SAVE) {
            String content = pendingSave;
            pendingSave = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null || content == null) {
                js("__onSaved", false, null);
                return;
            }
            try (OutputStream os = getContentResolver().openOutputStream(data.getData())) {
                if (os == null) throw new Exception("datoteka nije dostupna");
                os.write(content.getBytes(StandardCharsets.UTF_8));
                js("__onSaved", true, null);
            } catch (Exception e) {
                js("__onSaved", false, e.getMessage());
            }
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.__back && window.__back()) ? 'y' : 'n'", value -> {
            if (value == null || !value.contains("y")) moveTaskToBack(true);
        });
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.__flush && window.__flush()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
