export function drawGoldP(context, x, y, size) {
  context.save();
  context.fillStyle = '#cfb991';
  context.font = `bold ${size}px Georgia, serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('P', x, y);
  context.restore();
}
