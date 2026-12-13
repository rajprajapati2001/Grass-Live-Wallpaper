package com.grasslive.wallpaper;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.opengl.GLSurfaceView;
import android.os.Build;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

public class GrassWallpaperService extends WallpaperService {

    @Override
    public Engine onCreateEngine() {
        return new GrassEngine();
    }

    private class GrassEngine extends Engine implements SharedPreferences.OnSharedPreferenceChangeListener {
        private WallpaperGLSurfaceView glSurfaceView;
        private GrassGLRenderer renderer;
        private SharedPreferences prefs;
        private BroadcastReceiver systemTimeReceiver;

        @Override
        public void onCreate(SurfaceHolder surfaceHolder) {
            super.onCreate(surfaceHolder);
            setTouchEventsEnabled(true);
            setOffsetNotificationsEnabled(true);

            renderer = new GrassGLRenderer(GrassWallpaperService.this);
            glSurfaceView = new WallpaperGLSurfaceView(GrassWallpaperService.this);
            glSurfaceView.setEGLContextClientVersion(3);
            glSurfaceView.setPreserveEGLContextOnPause(true);
            glSurfaceView.setRenderer(renderer);
            glSurfaceView.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);

            prefs = getSharedPreferences(WallpaperPrefs.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.registerOnSharedPreferenceChangeListener(this);

            systemTimeReceiver = new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent intent) {
                    if (renderer != null) {
                        renderer.onSystemTimeOrWake();
                    }
                }
            };
            IntentFilter filter = new IntentFilter();
            filter.addAction(Intent.ACTION_TIME_TICK);
            filter.addAction(Intent.ACTION_TIME_CHANGED);
            filter.addAction(Intent.ACTION_TIMEZONE_CHANGED);
            filter.addAction(Intent.ACTION_DATE_CHANGED);
            filter.addAction(Intent.ACTION_SCREEN_ON);
            filter.addAction(Intent.ACTION_USER_PRESENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(systemTimeReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(systemTimeReceiver, filter);
            }
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences sharedPreferences, String key) {
            if (renderer != null) {
                renderer.reloadPrefs();
            }
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            super.onVisibilityChanged(visible);
            if (glSurfaceView != null) {
                if (visible) {
                    if (renderer != null) {
                        renderer.onSystemTimeOrWake();
                        renderer.reloadPrefs();
                    }
                    glSurfaceView.onResume();
                } else {
                    glSurfaceView.onPause();
                }
            }
        }

        @Override
        public void onOffsetsChanged(
            float xOffset, float yOffset,
            float xOffsetStep, float yOffsetStep,
            int xPixelOffset, int yPixelOffset
        ) {
            if (renderer != null) {
                renderer.setParallaxOffset(xOffset);
            }
        }

        @Override
        public void onTouchEvent(MotionEvent event) {
            if (renderer != null) {
                int action = event.getActionMasked();
                if (action == MotionEvent.ACTION_DOWN) {
                    renderer.onTouchDown(event.getX(), event.getY());
                } else if (action == MotionEvent.ACTION_MOVE) {
                    renderer.onTouchMove(event.getX(), event.getY());
                } else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
                    renderer.onTouchUp();
                }
            }
            super.onTouchEvent(event);
        }

        @Override
        public void onDestroy() {
            super.onDestroy();
            if (prefs != null) {
                prefs.unregisterOnSharedPreferenceChangeListener(this);
            }
            if (systemTimeReceiver != null) {
                try {
                    unregisterReceiver(systemTimeReceiver);
                } catch (IllegalArgumentException ignored) {
                }
            }
            if (glSurfaceView != null) {
                glSurfaceView.onDestroy();
                glSurfaceView = null;
            }
        }

        private class WallpaperGLSurfaceView extends GLSurfaceView {
            WallpaperGLSurfaceView(Context context) {
                super(context);
            }

            @Override
            public SurfaceHolder getHolder() {
                return getSurfaceHolder();
            }

            public void onDestroy() {
                super.onDetachedFromWindow();
            }
        }
    }
}
