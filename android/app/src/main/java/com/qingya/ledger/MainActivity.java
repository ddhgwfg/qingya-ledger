package com.qingya.ledger;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.qingya.ledger.autobook.AutoBookPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AutoBookPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
