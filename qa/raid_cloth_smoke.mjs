// The same verifier with a shorter live capture, useful before editing.
process.argv.push('--short')
await import('./raid_cloth_verify.mjs')
