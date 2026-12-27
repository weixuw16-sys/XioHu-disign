package com.xiohu.littleuniverse;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle state) {
        registerPlugin(BoboRoomPlugin.class);
        super.onCreate(state);
    }
}
