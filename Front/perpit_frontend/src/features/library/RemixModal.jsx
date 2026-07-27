import React, { useState } from 'react';
import { Button, Modal, OptionGroup } from '../../shared/ui';
import {
  DEFAULT_OPTIONS, DIFFICULTY, INSTRUMENT, PURPOSE, SHEET_COST, STYLE,
} from '../../shared/lib/sheetOptions';

export default function RemixModal({ sheet, onConfirm, onClose, loading }) {
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const set = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }));

  return (
    <Modal
      open={Boolean(sheet)}
      onClose={onClose}
      title="다시 만들기"
      subtitle={sheet?.name}
      closable={!loading}
      actions={[
        <Button key="c" variant="ghost" onClick={onClose} disabled={loading}>취소</Button>,
        <Button key="g" variant="primary" onClick={() => onConfirm(options)} disabled={loading}>
          {loading ? '요청 중...' : `${SHEET_COST}토큰으로 만들기`}
        </Button>,
      ]}
    >
      <OptionGroup label="악기" options={INSTRUMENT} value={options.instrument} onChange={set('instrument')} disabled={loading} />
      <OptionGroup label="목적" options={PURPOSE} value={options.purpose} onChange={set('purpose')} disabled={loading} />
      <OptionGroup label="스타일" options={STYLE} value={options.style} onChange={set('style')} disabled={loading} />
      <OptionGroup label="난이도" options={DIFFICULTY} value={options.difficulty} onChange={set('difficulty')} disabled={loading} />
    </Modal>
  );
}
