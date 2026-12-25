package com.liarsbar.game;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Android 15 将系统栏绘制在窗口内，给 WebView 安全边距保留深色底。 */
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView().getParent() instanceof View) {
            View container = (View) getBridge().getWebView().getParent();
            container.setBackgroundColor(Color.rgb(13, 8, 6));
        }
    }
}
