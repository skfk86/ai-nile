#!/usr/bin/env bash
# يضيف إضافة PlayBilling (Google Play Billing 8) لمشروع أندرويد Capacitor المولَّد
set -euo pipefail
BILLING_VERSION="${BILLING_VERSION:-8.3.0}"
MA=$(find android/app/src/main/java -name MainActivity.java | head -1)
[ -n "$MA" ] || { echo "MainActivity.java not found"; exit 1; }
PKG_LINE=$(grep -m1 '^package ' "$MA")
mkdir -p android/app/src/main/java/com/nile/billing
cp native/PlayBillingPlugin.java android/app/src/main/java/com/nile/billing/
cat > "$MA" <<JAVA
$PKG_LINE

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.nile.billing.PlayBillingPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PlayBillingPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
JAVA
G=android/app/build.gradle
grep -q "com.android.billingclient:billing" "$G" || sed -i "0,/^dependencies {/s//dependencies {\n    implementation \"com.android.billingclient:billing:${BILLING_VERSION}\"/" "$G"
grep -n "billingclient" "$G"
echo "✓ PlayBilling plugin added ($MA)"
