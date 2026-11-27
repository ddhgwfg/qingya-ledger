package com.qingya.ledger.autobook;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.qingya.ledger.MainActivity;

/**
 * 原生桌面悬浮薄荷绿轻确认卡片：
 * 付款完留在支付宝/微信或桌面时直接从底部浮出，点「确认入账」一键记账，无需跳转切换 App
 */
public final class FloatingConfirmOverlay {
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static View activeView;

    private FloatingConfirmOverlay() {}

    public static boolean canShow(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return Settings.canDrawOverlays(ctx);
        }
        return true;
    }

    public static void show(
        Context rawCtx,
        String signalId,
        String channel,
        String amountKey,
        String rawText
    ) {
        Context ctx = rawCtx.getApplicationContext();
        if (!canShow(ctx)) return;

        MAIN.post(() -> {
            dismiss(ctx);
            WindowManager wm = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
            if (wm == null) return;

            int layoutType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                    | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            );
            lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
            lp.y = dp(ctx, 28);

            LinearLayout wrapper = new LinearLayout(ctx);
            wrapper.setOrientation(LinearLayout.VERTICAL);
            wrapper.setPadding(dp(ctx, 16), 0, dp(ctx, 16), 0);

            LinearLayout card = new LinearLayout(ctx);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setPadding(dp(ctx, 18), dp(ctx, 16), dp(ctx, 18), dp(ctx, 16));
            GradientDrawable cardBg = new GradientDrawable();
            cardBg.setColor(Color.parseColor("#FFFFFF"));
            cardBg.setCornerRadius(dp(ctx, 22));
            cardBg.setStroke(dp(ctx, 1), Color.parseColor("#D8EEE6"));
            card.setBackground(cardBg);
            card.setElevation(dp(ctx, 12));

            // 顶行：青芽记账标题 + 渠道标识 + 金额
            LinearLayout topRow = new LinearLayout(ctx);
            topRow.setOrientation(LinearLayout.HORIZONTAL);
            topRow.setGravity(Gravity.CENTER_VERTICAL);

            String chName = "alipay".equals(channel)
                ? "支付宝"
                : ("wechat".equals(channel) ? "微信支付" : "银行/云闪付");

            TextView badge = new TextView(ctx);
            badge.setText("青芽自动记账 · " + chName);
            badge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            badge.setTextColor(Color.parseColor("#2C886E"));
            badge.setTypeface(null, Typeface.BOLD);
            GradientDrawable badgeBg = new GradientDrawable();
            badgeBg.setColor(Color.parseColor("#E6F6F0"));
            badgeBg.setCornerRadius(dp(ctx, 12));
            badge.setBackground(badgeBg);
            badge.setPadding(dp(ctx, 10), dp(ctx, 4), dp(ctx, 10), dp(ctx, 4));
            topRow.addView(badge);

            View spacer = new View(ctx);
            topRow.addView(spacer, new LinearLayout.LayoutParams(0, 1, 1f));

            TextView amountTv = new TextView(ctx);
            amountTv.setText("¥" + amountKey);
            amountTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
            amountTv.setTextColor(Color.parseColor("#DF6259"));
            amountTv.setTypeface(null, Typeface.BOLD);
            topRow.addView(amountTv);

            card.addView(topRow);

            // 识别摘要
            TextView rawTv = new TextView(ctx);
            rawTv.setText(rawText);
            rawTv.setMaxLines(2);
            rawTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
            rawTv.setTextColor(Color.parseColor("#5C706A"));
            LinearLayout.LayoutParams rawLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            rawLp.topMargin = dp(ctx, 10);
            card.addView(rawTv, rawLp);

            // 底部按钮行：忽略 | 修改分类 | 确认入账
            LinearLayout btnRow = new LinearLayout(ctx);
            btnRow.setOrientation(LinearLayout.HORIZONTAL);
            LinearLayout.LayoutParams btnRowLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            btnRowLp.topMargin = dp(ctx, 14);

            TextView ignoreBtn = makePillButton(ctx, "忽略", "#F2F6F4", "#5F736C", false);
            ignoreBtn.setOnClickListener(v -> {
                AutoBookConfig.removeSignalById(ctx, signalId);
                dismiss(ctx);
            });

            TextView editBtn = makePillButton(ctx, "改分类", "#EBF7F3", "#2E8C71", false);
            editBtn.setOnClickListener(v -> {
                dismiss(ctx);
                Intent open = new Intent(ctx, MainActivity.class);
                open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                ctx.startActivity(open);
            });

            TextView confirmBtn = makePillButton(ctx, "确认入账", "#45AC8E", "#FFFFFF", true);
            confirmBtn.setOnClickListener(v -> {
                AutoBookConfig.markSignalAutoConfirmed(ctx, signalId);
                dismiss(ctx);
                Toast.makeText(ctx, "已记入青芽账本 ¥" + amountKey, Toast.LENGTH_SHORT).show();
            });

            LinearLayout.LayoutParams smallLp = new LinearLayout.LayoutParams(0, dp(ctx, 40), 1f);
            smallLp.rightMargin = dp(ctx, 8);
            btnRow.addView(ignoreBtn, smallLp);

            LinearLayout.LayoutParams midLp = new LinearLayout.LayoutParams(0, dp(ctx, 40), 1f);
            midLp.rightMargin = dp(ctx, 8);
            btnRow.addView(editBtn, midLp);

            LinearLayout.LayoutParams primaryLp = new LinearLayout.LayoutParams(0, dp(ctx, 40), 1.5f);
            btnRow.addView(confirmBtn, primaryLp);

            card.addView(btnRow, btnRowLp);
            wrapper.addView(card);

            try {
                wm.addView(wrapper, lp);
                activeView = wrapper;
                // 12 秒无人操作自动收起卡片，记录保留在待确认队列中供下次打开 App 处理
                MAIN.postDelayed(() -> {
                    if (activeView == wrapper) {
                        dismiss(ctx);
                    }
                }, 12_000L);
            } catch (Exception ignored) {
                activeView = null;
            }
        });
    }

    public static void dismiss(Context rawCtx) {
        MAIN.post(() -> {
            if (activeView != null) {
                try {
                    WindowManager wm = (WindowManager) rawCtx
                        .getApplicationContext()
                        .getSystemService(Context.WINDOW_SERVICE);
                    if (wm != null) {
                        wm.removeView(activeView);
                    }
                } catch (Exception ignored) {}
                activeView = null;
            }
        });
    }

    private static TextView makePillButton(
        Context ctx,
        String label,
        String bgHex,
        String textHex,
        boolean bold
    ) {
        TextView btn = new TextView(ctx);
        btn.setText(label);
        btn.setGravity(Gravity.CENTER);
        btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        btn.setTextColor(Color.parseColor(textHex));
        if (bold) btn.setTypeface(null, Typeface.BOLD);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(bgHex));
        bg.setCornerRadius(dp(ctx, 13));
        btn.setBackground(bg);
        return btn;
    }

    private static int dp(Context ctx, int dp) {
        return Math.round(dp * ctx.getResources().getDisplayMetrics().density);
    }
}
