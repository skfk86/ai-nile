// الإعلانات والإشعارات وزر الرجوع
// ══════════════════════════════════════════════════════════
// AdMob — إعلان مكافأة + إعلان بيني كل 3 دروس
// ══════════════════════════════════════════════════════════

// IDs التجريبية — استبدلها بـ IDs الحقيقية من AdMob
const AD = {
  rewarded:     'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712'
};

let _completedSinceAd = 0; // عداد للإعلان البيني

function adMob() {
  if (typeof Capacitor === 'undefined') return null;
  if (!Capacitor.isNativePlatform()) return null;
  return Capacitor.Plugins?.AdMob || null;
}

async function initAdMob() {
  const am = adMob(); if (!am) return;
  try { await am.initialize({ testingDevices: [], initializeForTesting: false }); }
  catch(e) { console.log('AdMob init:', e); }
}

let _rewardedListenerHandle = null;

// إعلان المكافأة — اختياري بعد إكمال الدرس
async function showRewarded(lessonIdx) {
  const am = adMob();
  if (!am) {
    // في المتصفح — أعطِ المكافأة مباشرة للاختبار
    giveBonus(lessonIdx); return;
  }
  try {
    if (_rewardedListenerHandle && typeof _rewardedListenerHandle.remove === 'function') {
      try { await _rewardedListenerHandle.remove(); } catch(e){}
    }
    const rewardHandler = () => giveBonus(lessonIdx);
    _rewardedListenerHandle = await am.addListener('onRewardedVideoAdReward', rewardHandler);
    try { await am.addListener('onRewardedVideoAdRewarded', rewardHandler); } catch(e){}
    await am.prepareRewardVideoAd({ adId: AD.rewarded });
    await am.showRewardVideoAd();
  } catch(e) {
    console.log('Rewarded error:', e);
    toast('لا يتوفر إعلان الآن، جرّب بعد قليل', 'info');
  }
}

function giveBonus(i) {
  if (!S.done[i] || S.rewarded[i]) return;
  S.rewarded[i] = true;
  S.bonusXp = (S.bonusXp || 0) + 20;
  const nw = checkAch(); save(); render();
  const rb = document.getElementById('rbtn'); if (rb) rb.remove();
  toast('XP مضاعف! 🎉 (+20 XP)');
  if (nw.length) setTimeout(() => toast("إنجاز جديد: " + nw[0]), 800);
}

// إعلان بيني — كل 3 دروس مكتملة
async function maybeInterstitial() {
  if (paidPro()) return;
  _completedSinceAd++;
  if (_completedSinceAd < 3) return;
  _completedSinceAd = 0;
  const am = adMob(); if (!am) return;
  try {
    await am.prepareInterstitial({ adId: AD.interstitial });
    await am.showInterstitial();
  } catch(e) { console.log('Interstitial:', e); }
}

// ══════════════════════════════════════════════════════════
// نظام الإشعارات والتذكير اليومي (الساعة 8:00 صباحاً)
// ══════════════════════════════════════════════════════════

let _dailyNotifTimer = null;

function localNotificationsPlugin() {
  if (typeof Capacitor === 'undefined') return null;
  if (!Capacitor.isNativePlatform()) return null;
  return Capacitor.Plugins?.LocalNotifications || null;
}

// جدولة إشعار أندرويد الأصلي عبر Capacitor
async function scheduleCapacitorDailyNotification(ln) {
  try {
    await ln.createChannel({
      id: 'daily_learning_reminder',
      name: 'تذكير التعلّم اليومي',
      description: 'إشعار يومي يذكّرك بمتابعة دروسك في AI Nile',
      importance: 4,
      visibility: 1
    });
  } catch(e) {
    console.log('Channel creation:', e);
  }

  try {
    await ln.cancel({ notifications: [{ id: 800 }] });
  } catch(e) {}

  try {
    await ln.schedule({
      notifications: [
        {
          id: 800,
          title: 'حان وقت التعلّم! 🚀',
          body: 'صباح الخير! 8:00 صباحاً — خصّص 5 دقائق اليوم لتطوير مهاراتك في الذكاء الاصطناعي مع AI Nile 🌊',
          channelId: 'daily_learning_reminder',
          schedule: {
            on: { hour: 8, minute: 0 },
            repeats: true,
            allowWhileIdle: false
          },
          smallIcon: 'ic_launcher',
          iconColor: '#27b5a3'
        }
      ]
    });
  } catch(e) {
    console.log('Capacitor schedule error:', e);
  }
}

// جدولة التذكير في بيئة الويب والمتصفحات
function scheduleWebDailyNotification() {
  if (_dailyNotifTimer) {
    clearTimeout(_dailyNotifTimer);
    _dailyNotifTimer = null;
  }
  if (!S.notif) return;

  const now = new Date();
  const next8 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0, 0);
  if (now.getTime() >= next8.getTime()) {
    next8.setDate(next8.getDate() + 1);
  }
  const delay = next8.getTime() - now.getTime();

  _dailyNotifTimer = setTimeout(() => {
    fireDailyNotification();
    scheduleWebDailyNotification();
  }, delay);
}

// إظهار إشعار التذكير اليومي
function fireDailyNotification() {
  if (!S.notif) return;
  const title = 'حان وقت التعلّم! 🚀';
  const body = 'صباح الخير! 8:00 صباحاً — خصّص 5 دقائق اليوم لتطوير مهاراتك في الذكاء الاصطناعي مع AI Nile 🌊';

  localStorage.setItem('ainile_last_notif_date', dk(new Date()));

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      const notif = new Notification(title, {
        body: body,
        icon: 'icon.png',
        badge: 'icon.png',
        tag: 'ai-nile-8am-reminder'
      });
      notif.onclick = () => {
        window.focus();
        notif.close();
      };
      return;
    } catch(e) {
      console.log('Web Notification error:', e);
    }
  }
  toast('🔔 ' + title + ': ' + body);
}

// تفعيل أو إلغاء تفعيل التذكير اليومي من الإعدادات
async function toggleDailyNotification() {
  if (!S.notif) {
    const ln = localNotificationsPlugin();
    if (ln) {
      try {
        const perm = await ln.requestPermissions();
        if (perm.display !== 'granted') {
          toast('يرجى منح إذن الإشعارات من إعدادات الهاتف');
          return;
        }
        await scheduleCapacitorDailyNotification(ln);
      } catch(e) {
        console.log('Capacitor notification error:', e);
      }
    } else if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'default') {
        const res = await Notification.requestPermission();
        if (res !== 'granted') {
          toast('يرجى السماح بالإشعارات لتفعيل التذكير');
          return;
        }
      } else if (Notification.permission === 'denied') {
        alert('الإشعارات محظورة في المتصفح. يرجى تفعيلها من إعدادات الموقع.');
        return;
      }
    }

    S.notif = true;
    save();
    render();
    scheduleWebDailyNotification();
    toast('تم تفعيل التذكير اليومي (الساعة 8:00 ص) 🔔');
  } else {
    const ln = localNotificationsPlugin();
    if (ln) {
      try {
        await ln.cancel({ notifications: [{ id: 800 }] });
      } catch(e) {}
    }
    if (_dailyNotifTimer) {
      clearTimeout(_dailyNotifTimer);
      _dailyNotifTimer = null;
    }

    S.notif = false;
    save();
    render();
    toast('تم تعطيل التذكير اليومي');
  }
}

// تهيئة نظام الإشعارات عند إقلاع التطبيق
async function initNotifications() {
  if (!S.notif) return;

  const ln = localNotificationsPlugin();
  if (ln) {
    try {
      const perm = await ln.checkPermissions();
      if (perm.display === 'granted') {
        await scheduleCapacitorDailyNotification(ln);
      }
    } catch(e) {}
  }

  scheduleWebDailyNotification();

  // تذكير لطيف عند فتح التطبيق في الصباح بعد الساعة 8 إذا لم يتم إنجاز درس اليوم بعد
  const todayKey = dk(new Date());
  const lastShown = localStorage.getItem('ainile_last_notif_date');
  const nowHour = new Date().getHours();
  if (nowHour >= 8 && nowHour < 12 && lastShown !== todayKey && (S.days[todayKey] || 0) === 0) {
    localStorage.setItem('ainile_last_notif_date', todayKey);
    setTimeout(() => {
      toast('صباح الخير! حان وقت درس اليوم في AI Nile 🌊');
    }, 1500);
  }
}

function initHardwareBack() {
  if (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform()) {
    const app = Capacitor.Plugins?.App;
    if (app) app.addListener('backButton', () => {
      if (closeTop()) return;
      if (tab !== 'home') go('home'); else app.exitApp();
    });
  }
  window.addEventListener('popstate', () => { closeTop(); });
}
