package au.com.glencoe.viewer;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

final class IncomingFiles {
    private static final List<JSONObject> PENDING = new ArrayList<>();

    private IncomingFiles() {}

    static synchronized void accept(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (Intent.ACTION_VIEW.equals(action) && intent.getData() != null) {
            add(context, intent.getData());
        } else if (Intent.ACTION_SEND.equals(action)) {
            Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) add(context, uri);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> uris = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (uris != null) {
                for (Uri uri : uris) add(context, uri);
            }
        }
    }

    static synchronized JSONArray take() {
        JSONArray out = new JSONArray();
        for (JSONObject item : PENDING) out.put(item);
        PENDING.clear();
        return out;
    }

    private static void add(Context context, Uri uri) {
        try {
            String name = displayName(context, uri);
            if (name == null || name.isEmpty()) name = "shared-file";
            byte[] bytes = readAll(context.getContentResolver(), uri);
            if (bytes == null || bytes.length == 0) return;
            JSONObject item = new JSONObject();
            item.put("name", name);
            item.put("mime", context.getContentResolver().getType(uri));
            item.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP));
            PENDING.add(item);
        } catch (Exception ignored) {
            // A file the system will not let us read is skipped rather than crashing the viewer.
        }
    }

    private static String displayName(Context context, Uri uri) {
        if ("file".equals(uri.getScheme()) && uri.getLastPathSegment() != null) {
            return uri.getLastPathSegment();
        }
        try (Cursor cursor = context.getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) return cursor.getString(idx);
            }
        } catch (Exception ignored) {}
        return uri.getLastPathSegment();
    }

    private static byte[] readAll(ContentResolver resolver, Uri uri) throws Exception {
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) return null;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }
}
