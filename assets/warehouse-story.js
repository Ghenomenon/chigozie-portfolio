(() => {
 const scene = document.getElementById('warehouse-story');
 const button = scene.querySelector('button');
 const stamp = scene.querySelector('.stamp');
 const caption = scene.querySelector('.caption');
 button.hidden = false;
 button.addEventListener('click', () => {
  const revised = scene.toggleAttribute('data-revised');
  button.textContent = revised ? 'Replay the earlier workflow' : 'Run the revised workflow';
  stamp.textContent = revised ? 'Flagged before picking' : 'Found during picking';
  caption.textContent = revised ? 'The stock check flags the shortfall before the picker starts.' : 'The picker discovers the shortfall after starting the order.';
 });
})();
