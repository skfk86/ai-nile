package com.nile.billing;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.android.billingclient.api.UnfetchedProduct;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Google Play Billing (subscriptions) for Capacitor apps, Play Billing Library 8.
 * JS: Capacitor.Plugins.PlayBilling  — connect, getProducts, purchase, getPurchases, manage.
 * Every step is also sent as a "log" event so the app can show it under "تفاصيل للدعم".
 */
@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final String TAG = "PlayBilling";
    private BillingClient client;
    private final Map<String, ProductDetails> cache = new HashMap<>();
    private PluginCall pendingPurchase;
    private boolean connecting = false;

    private void log(String msg) {
        Log.d(TAG, msg);
        JSObject o = new JSObject();
        o.put("msg", msg);
        notifyListeners("log", o);
    }

    private static String fmt(BillingResult r) {
        return r == null ? "null" : (codeName(r.getResponseCode()) + "(" + r.getResponseCode() + ") " + r.getDebugMessage());
    }

    private static String codeName(int c) {
        switch (c) {
            case BillingResponseCode.OK: return "OK";
            case BillingResponseCode.USER_CANCELED: return "USER_CANCELED";
            case BillingResponseCode.SERVICE_UNAVAILABLE: return "SERVICE_UNAVAILABLE";
            case BillingResponseCode.BILLING_UNAVAILABLE: return "BILLING_UNAVAILABLE";
            case BillingResponseCode.ITEM_UNAVAILABLE: return "ITEM_UNAVAILABLE";
            case BillingResponseCode.DEVELOPER_ERROR: return "DEVELOPER_ERROR";
            case BillingResponseCode.ERROR: return "ERROR";
            case BillingResponseCode.ITEM_ALREADY_OWNED: return "ITEM_ALREADY_OWNED";
            case BillingResponseCode.ITEM_NOT_OWNED: return "ITEM_NOT_OWNED";
            case BillingResponseCode.SERVICE_DISCONNECTED: return "SERVICE_DISCONNECTED";
            case BillingResponseCode.FEATURE_NOT_SUPPORTED: return "FEATURE_NOT_SUPPORTED";
            case BillingResponseCode.NETWORK_ERROR: return "NETWORK_ERROR";
            default: return "CODE";
        }
    }

    private JSObject resultObj(BillingResult r) {
        JSObject o = new JSObject();
        o.put("responseCode", r == null ? -99 : r.getResponseCode());
        o.put("code", r == null ? "NULL" : codeName(r.getResponseCode()));
        o.put("debugMessage", r == null ? "" : r.getDebugMessage());
        return o;
    }

    private synchronized BillingClient client() {
        if (client == null) {
            client = BillingClient.newBuilder(getContext())
                    .setListener(this)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .enableAutoServiceReconnection()
                    .build();
        }
        return client;
    }

    /** Runs the task once the client is connected, or fails the call with the setup result. */
    private final Map<PluginCall, Runnable> pendingTasks = new HashMap<>();

    private void whenReady(PluginCall call, Runnable task) {
        BillingClient c = client();
        if (c.isReady()) { task.run(); return; }
        synchronized (pendingTasks) {
            pendingTasks.put(call, task);
            if (connecting) return;
            connecting = true;
        }
        log("startConnection");
        c.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                log("setup finished: " + fmt(r));
                Map<PluginCall, Runnable> jobs;
                synchronized (pendingTasks) {
                    connecting = false;
                    jobs = new HashMap<>(pendingTasks);
                    pendingTasks.clear();
                }
                for (Map.Entry<PluginCall, Runnable> e : jobs.entrySet()) {
                    if (r.getResponseCode() == BillingResponseCode.OK) e.getValue().run();
                    else e.getKey().reject("setup: " + fmt(r), codeName(r.getResponseCode()), null, resultObj(r));
                }
            }
            @Override
            public void onBillingServiceDisconnected() {
                synchronized (pendingTasks) { connecting = false; }
                log("service disconnected");
            }
        });
    }

    @PluginMethod
    public void connect(PluginCall call) {
        whenReady(call, () -> {
            JSObject o = resultObj(null);
            o.put("responseCode", 0);
            o.put("code", "OK");
            o.put("ready", true);
            call.resolve(o);
        });
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        JSArray idsArr = call.getArray("ids");
        final List<String> ids = new ArrayList<>();
        try { for (int i = 0; i < idsArr.length(); i++) ids.add(idsArr.getString(i)); }
        catch (Exception e) { call.reject("ids missing"); return; }
        whenReady(call, () -> {
            List<QueryProductDetailsParams.Product> list = new ArrayList<>();
            for (String id : ids)
                list.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(ProductType.SUBS).build());
            log("query products " + ids);
            client().queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(),
                    (BillingResult r, QueryProductDetailsResult res) -> {
                        log("products result: " + fmt(r));
                        JSObject out = resultObj(r);
                        JSArray prods = new JSArray();
                        JSArray unf = new JSArray();
                        if (res != null) {
                            for (ProductDetails pd : res.getProductDetailsList()) {
                                cache.put(pd.getProductId(), pd);
                                prods.put(productJson(pd));
                            }
                            for (UnfetchedProduct u : res.getUnfetchedProductList()) {
                                JSObject x = new JSObject();
                                x.put("productId", u.getProductId());
                                x.put("statusCode", u.getStatusCode());
                                unf.put(x);
                                log("unfetched " + u.getProductId() + " status " + u.getStatusCode());
                            }
                        }
                        log("products: " + prods.length() + ", unfetched: " + unf.length());
                        out.put("products", prods);
                        out.put("unfetched", unf);
                        call.resolve(out);
                    });
        });
    }

    private JSObject productJson(ProductDetails pd) {
        JSObject p = new JSObject();
        p.put("productId", pd.getProductId());
        p.put("title", pd.getTitle());
        p.put("name", pd.getName());
        JSArray offers = new JSArray();
        List<ProductDetails.SubscriptionOfferDetails> subs = pd.getSubscriptionOfferDetails();
        if (subs != null) for (ProductDetails.SubscriptionOfferDetails od : subs) {
            JSObject o = new JSObject();
            o.put("basePlanId", od.getBasePlanId());
            o.put("offerId", od.getOfferId());
            o.put("offerToken", od.getOfferToken());
            o.put("tags", new JSArray(od.getOfferTags()));
            JSArray phases = new JSArray();
            for (ProductDetails.PricingPhase ph : od.getPricingPhases().getPricingPhaseList()) {
                JSObject x = new JSObject();
                x.put("price", ph.getFormattedPrice());
                x.put("micros", ph.getPriceAmountMicros());
                x.put("currency", ph.getPriceCurrencyCode());
                x.put("period", ph.getBillingPeriod());
                x.put("cycles", ph.getBillingCycleCount());
                x.put("recurrence", ph.getRecurrenceMode());
                phases.put(x);
            }
            o.put("phases", phases);
            offers.put(o);
        }
        p.put("offers", offers);
        return p;
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        final String productId = call.getString("productId");
        final String offerToken = call.getString("offerToken");
        whenReady(call, () -> {
            ProductDetails pd = cache.get(productId);
            if (pd == null || offerToken == null) { call.reject("product not loaded", "NOT_LOADED"); return; }
            Activity act = getActivity();
            if (act == null) { call.reject("no activity", "NO_ACTIVITY"); return; }
            if (pendingPurchase != null) pendingPurchase.reject("replaced", "REPLACED");
            pendingPurchase = call;
            List<BillingFlowParams.ProductDetailsParams> pl = new ArrayList<>();
            pl.add(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd).setOfferToken(offerToken).build());
            final BillingFlowParams params = BillingFlowParams.newBuilder().setProductDetailsParamsList(pl).build();
            act.runOnUiThread(() -> {
                BillingResult r = client().launchBillingFlow(act, params);
                log("launchBillingFlow: " + fmt(r));
                if (r.getResponseCode() != BillingResponseCode.OK && pendingPurchase == call) {
                    pendingPurchase = null;
                    call.reject("launch: " + fmt(r), codeName(r.getResponseCode()), null, resultObj(r));
                }
            });
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> purchases) {
        log("purchases updated: " + fmt(r) + " n=" + (purchases == null ? 0 : purchases.size()));
        JSObject out = resultObj(r);
        out.put("purchases", purchasesJson(purchases));
        if (purchases != null) for (Purchase p : purchases) ack(p);
        notifyListeners("purchasesUpdated", out);
        PluginCall c = pendingPurchase;
        pendingPurchase = null;
        if (c != null) c.resolve(out);
    }

    private void ack(Purchase p) {
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && !p.isAcknowledged()) {
            client().acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(),
                    r -> log("acknowledge " + p.getProducts() + ": " + fmt(r)));
        }
    }

    private JSArray purchasesJson(List<Purchase> purchases) {
        JSArray arr = new JSArray();
        if (purchases == null) return arr;
        for (Purchase p : purchases) {
            JSObject o = new JSObject();
            o.put("products", new JSArray(p.getProducts()));
            o.put("state", p.getPurchaseState()); // 1 purchased, 2 pending
            o.put("acknowledged", p.isAcknowledged());
            o.put("autoRenewing", p.isAutoRenewing());
            o.put("orderId", p.getOrderId());
            o.put("time", p.getPurchaseTime());
            o.put("token", p.getPurchaseToken());
            arr.put(o);
        }
        return arr;
    }

    @PluginMethod
    public void getPurchases(PluginCall call) {
        whenReady(call, () -> client().queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(ProductType.SUBS).build(),
                (BillingResult r, List<Purchase> list) -> {
                    log("owned subs: " + fmt(r) + " n=" + (list == null ? 0 : list.size()));
                    if (list != null) for (Purchase p : list) ack(p);
                    JSObject out = resultObj(r);
                    out.put("purchases", purchasesJson(list));
                    call.resolve(out);
                }));
    }

    @PluginMethod
    public void manage(PluginCall call) {
        String pid = call.getString("productId", "");
        String url = "https://play.google.com/store/account/subscriptions"
                + (pid.isEmpty() ? "" : "?sku=" + Uri.encode(pid) + "&package=" + Uri.encode(getContext().getPackageName()));
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("open failed: " + e.getMessage()); }
    }
}
