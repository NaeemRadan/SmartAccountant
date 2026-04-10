package com.courses.smartaccountant

import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val webView: WebView = findViewById(R.id.webView)

        // تفعيل الجافاسكريبت وحفظ البيانات المحلية وفك قيود أمان الأندرويد للملفات المحلية
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccessFromFileURLs = true
            allowUniversalAccessFromFileURLs = true
        }

        // منع فتح الروابط في متصفح خارجي
        webView.webViewClient = WebViewClient()
        
        // تفعيل النوافذ المنبثقة للجافاسكريبت (الأليرت وتأكيد الحذف)
        webView.webChromeClient = WebChromeClient()

        // تشغيل ملف الـ HTML الخاص بنا
        webView.loadUrl("file:///android_asset/index.html")
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        val webView: WebView = findViewById(R.id.webView)
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}