package au.com.glencoe.viewer;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "GlencoeFiles")
public class GlencoeFilesPlugin extends Plugin {
    @PluginMethod
    public void takePending(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("files", IncomingFiles.take());
        call.resolve(ret);
    }
}
