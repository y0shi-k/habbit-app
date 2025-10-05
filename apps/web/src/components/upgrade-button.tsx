'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export default function UpgradeButton() {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
      });

      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      alert('エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleUpgrade} disabled={loading} variant="default">
      {loading ? '処理中...' : '⭐ Proにアップグレード（¥980/月）'}
    </Button>
  );
}
