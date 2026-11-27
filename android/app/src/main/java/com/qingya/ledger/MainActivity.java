package com.qingya.ledger;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.qingya.ledger.autobook.AutoBookPlugin;
import com.qingya.ledger.autobook.FloatingConfirmOverlay;

public class MainActivity extends BridgeActivity {
    private static final int REQ_POST_NOTIFICATIONS = 1001;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AutoBookPlugin.class);
        super.onCreate(savedInstanceState);

        // Android 13+ 主动申请通知权限，确保后台自动记账能正常发出提醒横幅
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    REQ_POST_NOTIFICATIONS
                );
            }
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        FloatingConfirmOverlay.dismiss(this);
        AutoBookPlugin.setForegroundResumed(true);
    }

    @Override
    public void onPause() {
        AutoBookPlugin.setForegroundResumed(false);
        super.onPause();
    }
}
