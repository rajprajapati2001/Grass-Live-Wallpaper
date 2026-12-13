package com.grasslive.wallpaper;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GrassWallpaperPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
