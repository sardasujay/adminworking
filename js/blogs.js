// ============================================
// BLOGS MODULE
// ============================================
// Purpose: Blog post management (CRUD) for InteriorCrew
// Dependencies: config.js, storage.js
// ============================================

// ── Helpers ──────────────────────────────────────────────────────────────────

function getBlogs() {
  const data = getFromStorage(STORAGE_KEYS.blogs);
  return Array.isArray(data) ? data : [];
}

function saveBlogs(list) {
  saveToStorage(STORAGE_KEYS.blogs, list);
}

function generateBlogId() {
  return 'BLG-' + Date.now();
}

function slugify(text) {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// ── Load / Render Blog Table (Admin) ─────────────────────────────────────────

function loadBlogs() {
  const blogs = getBlogs();
  const searchVal = (document.getElementById('searchBlogs') || {}).value || '';
  const filterStatus = (document.getElementById('filterBlogStatus') || {}).value || '';
  const filterCat = (document.getElementById('filterBlogCategory') || {}).value || '';

  let filtered = blogs.filter(b => {
    const matchSearch = !searchVal ||
      b.title.toLowerCase().includes(searchVal.toLowerCase()) ||
      (b.excerpt || '').toLowerCase().includes(searchVal.toLowerCase()) ||
      (b.author || '').toLowerCase().includes(searchVal.toLowerCase());
    const matchStatus = !filterStatus || b.status === filterStatus;
    const matchCat = !filterCat || b.category === filterCat;
    return matchSearch && matchStatus && matchCat;
  });

  // Newest first
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const tbody = document.getElementById('blogsTableBody');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="no-data">No blog posts yet. Click "New Post" to get started.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(b => {
    const statusBadge = b.status === 'published'
      ? '<span style="background:#4CAF50;color:#fff;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;">Published</span>'
      : '<span style="background:#FF9800;color:#fff;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;">Draft</span>';
    const featuredBadge = b.featured
      ? '<span style="background:#c19a6b;color:#000;padding:2px 7px;border-radius:10px;font-size:10px;font-weight:700;margin-left:5px;">★</span>'
      : '';
    const coverThumb = b.cover
      ? `<img src="${b.cover}" style="width:48px;height:36px;object-fit:cover;border-radius:4px;border:1px solid #333;">`
      : `<div style="width:48px;height:36px;background:#1a1a1a;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#444;"><i class="fas fa-image"></i></div>`;

    return `<tr>
      <td>${coverThumb}</td>
      <td>
        <strong style="color:#fff;">${b.title}</strong>${featuredBadge}<br>
        <span style="color:#666;font-size:11px;">${b.slug || ''}</span>
      </td>
      <td><span style="color:#c19a6b;font-size:12px;">${b.category || '—'}</span></td>
      <td style="color:#aaa;font-size:12px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${b.excerpt || ''}">${b.excerpt || '—'}</td>
      <td style="color:#888;font-size:12px;">${b.author || 'InteriorCrew'}</td>
      <td>${statusBadge}</td>
      <td style="font-size:12px;color:#888;">${formatBlogDate(b.createdAt)}</td>
      <td>
        <button onclick="showEditBlog('${b.id}')" title="Edit" style="background:#2196F3;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-edit"></i></button>
        <button onclick="toggleBlogStatus('${b.id}')" title="Toggle Publish" style="background:#FF9800;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-globe"></i></button>
        <button onclick="toggleBlogFeatured('${b.id}')" title="Toggle Featured" style="background:#c19a6b;color:#000;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-star"></i></button>
        <button onclick="deleteBlog('${b.id}')" title="Delete" style="background:#f44336;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;font-size:12px;"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');

  populateBlogCategoryFilter(blogs);
}

function formatBlogDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function populateBlogCategoryFilter(blogs) {
  const sel = document.getElementById('filterBlogCategory');
  if (!sel) return;
  const current = sel.value;
  const cats = [...new Set(blogs.map(b => b.category).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">All Categories</option>' +
    cats.map(c => `<option value="${c}" ${c === current ? 'selected' : ''}>${c}</option>`).join('');
}

// ── Add / Edit Modal ──────────────────────────────────────────────────────────

function showAddBlog() {
  openBlogModal(null);
}

function showEditBlog(id) {
  const blog = getBlogs().find(b => b.id === id);
  if (blog) openBlogModal(blog);
}

function openBlogModal(blog) {
  const isEdit = !!blog;
  const b = blog || {};

  const modalBody = document.getElementById('modalBody');
  if (!modalBody) return;

  modalBody.innerHTML = `
    <h3 style="color:#c19a6b;margin-bottom:20px;border-bottom:1px solid #333;padding-bottom:10px;">
      <i class="fas fa-pen-nib"></i> ${isEdit ? 'Edit Blog Post' : 'New Blog Post'}
    </h3>

    <form id="blogForm" onsubmit="saveBlog(event)">

      <!-- Row 1: Title + Slug -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Post Title *</label>
          <input type="text" id="blogTitle" value="${b.title || ''}" required oninput="autoSlug()"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            placeholder="e.g. 5 Interior Design Trends for 2026">
        </div>
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Slug (URL) <span style="color:#555;font-size:11px;">auto-filled</span></label>
          <input type="text" id="blogSlug" value="${b.slug || ''}"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#888;border-radius:6px;font-size:13px;box-sizing:border-box;"
            placeholder="5-interior-design-trends-for-2026">
        </div>
      </div>

      <!-- Row 2: Category + Author -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Category *</label>
          <input type="text" id="blogCategory" value="${b.category || ''}" required list="blogCatList"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            placeholder="e.g. Interior Design">
          <datalist id="blogCatList">
            <option value="Interior Design">
            <option value="Home Tips">
            <option value="Project Showcase">
            <option value="DIY & Decor">
            <option value="Handcrafted Artisans">
            <option value="Materials & Finishes">
            <option value="Before & After">
          </datalist>
        </div>
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Author</label>
          <input type="text" id="blogAuthor" value="${b.author || 'InteriorCrew'}"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            placeholder="InteriorCrew">
        </div>
      </div>

      <!-- Row 3: Cover Image -->
      <div style="margin-bottom:16px;">
        <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Cover Image (URL or upload)</label>
        <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap;">
          <input type="text" id="blogCoverUrl" value="${b.cover || ''}" oninput="previewBlogCoverFromUrl()"
            style="flex:1;min-width:200px;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;box-sizing:border-box;"
            placeholder="https://... or upload below">
          <label style="cursor:pointer;padding:10px 14px;background:#1a1a1a;border:1px solid #333;border-radius:6px;color:#aaa;font-size:13px;white-space:nowrap;">
            <i class="fas fa-upload"></i> Upload
            <input type="file" accept="image/*" onchange="previewBlogCoverFromFile(this)" style="display:none;">
          </label>
        </div>
        <div id="blogCoverPreview" style="margin-top:10px;">
          ${b.cover ? `<img src="${b.cover}" style="height:80px;border-radius:6px;border:1px solid #333;object-fit:cover;">` : ''}
        </div>
      </div>

      <!-- Row 4: Excerpt -->
      <div style="margin-bottom:16px;">
        <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">
          Short Description / Excerpt * <span style="color:#555;font-size:11px;">(shown on listing cards)</span>
        </label>
        <textarea id="blogExcerpt" rows="3" required maxlength="300"
          style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;resize:vertical;box-sizing:border-box;"
          placeholder="A short summary of this post (max 300 characters)...">${b.excerpt || ''}</textarea>
      </div>

      <!-- Row 5: Full Content -->
      <div style="margin-bottom:16px;">
        <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">
          Full Content *
          <span style="color:#555;font-size:11px;margin-left:8px;">Tip: use blank lines to separate paragraphs. Start a line with ## for headings.</span>
        </label>
        <textarea id="blogContent" rows="14" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#e0e0e0;border-radius:6px;font-size:14px;line-height:1.7;resize:vertical;box-sizing:border-box;font-family:'Poppins',sans-serif;"
          placeholder="## Introduction&#10;&#10;Write your full blog post here...&#10;&#10;## Section Title&#10;&#10;Your content...">${b.content || ''}</textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:4px;">
          <span id="blogWordCount" style="color:#555;font-size:11px;">0 words</span>
        </div>
      </div>

      <!-- Row 6: Tags -->
      <div style="margin-bottom:16px;">
        <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">
          Tags <span style="color:#555;font-size:11px;">(comma separated)</span>
        </label>
        <input type="text" id="blogTags" value="${(b.tags || []).join(', ')}"
          style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;box-sizing:border-box;"
          placeholder="modular kitchen, interior design, wardrobe tips">
      </div>

      <!-- Row 7: Status + Featured -->
      <div style="display:flex;gap:30px;align-items:center;flex-wrap:wrap;margin-bottom:20px;">
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:8px;display:block;">Status</label>
          <div style="display:flex;gap:16px;">
            <label style="cursor:pointer;display:flex;align-items:center;gap:7px;color:#aaa;font-size:14px;">
              <input type="radio" name="blogStatus" value="draft" ${(!b.status || b.status === 'draft') ? 'checked' : ''} style="accent-color:#FF9800;">
              <span style="color:#FF9800;font-weight:600;">Draft</span>
            </label>
            <label style="cursor:pointer;display:flex;align-items:center;gap:7px;color:#aaa;font-size:14px;">
              <input type="radio" name="blogStatus" value="published" ${b.status === 'published' ? 'checked' : ''} style="accent-color:#4CAF50;">
              <span style="color:#4CAF50;font-weight:600;">Published</span>
            </label>
          </div>
        </div>
        <div>
          <label style="cursor:pointer;display:flex;align-items:center;gap:10px;color:#aaa;font-size:14px;margin-top:20px;">
            <input type="checkbox" id="blogFeatured" ${b.featured ? 'checked' : ''} style="accent-color:#c19a6b;width:16px;height:16px;">
            <span style="color:#c19a6b;font-weight:600;"><i class="fas fa-star"></i> Featured Post</span>
          </label>
        </div>
      </div>

      <input type="hidden" id="blogEditId" value="${b.id || ''}">

      <div style="display:flex;gap:10px;justify-content:flex-end;border-top:1px solid #222;padding-top:16px;">
        <button type="button" onclick="closeModal()" style="padding:12px 24px;background:#333;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">
          Cancel
        </button>
        <button type="submit" name="saveAs" value="draft" onclick="setDraftSave()"
          style="padding:12px 22px;background:#FF9800;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">
          <i class="fas fa-save"></i> Save as Draft
        </button>
        <button type="submit" name="saveAs" value="published" onclick="setPublishSave()"
          style="padding:12px 22px;background:#4CAF50;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">
          <i class="fas fa-globe"></i> ${isEdit ? 'Update' : 'Publish'}
        </button>
      </div>

    </form>
  `;

  // Word count live
  const contentEl = document.getElementById('blogContent');
  const wcEl = document.getElementById('blogWordCount');
  function updateWc() {
    const words = contentEl.value.trim().split(/\s+/).filter(w => w).length;
    wcEl.textContent = words + ' word' + (words !== 1 ? 's' : '');
  }
  contentEl.addEventListener('input', updateWc);
  updateWc();

  document.getElementById('modal').style.display = 'block';
}

let _blogSaveStatus = null;
function setDraftSave()   { _blogSaveStatus = 'draft'; }
function setPublishSave() { _blogSaveStatus = 'published'; }

function autoSlug() {
  const title = document.getElementById('blogTitle').value;
  const slugEl = document.getElementById('blogSlug');
  if (slugEl) slugEl.value = slugify(title);
}

function previewBlogCoverFromUrl() {
  const url = document.getElementById('blogCoverUrl').value.trim();
  const prev = document.getElementById('blogCoverPreview');
  if (!prev) return;
  prev.innerHTML = url ? `<img src="${url}" style="height:80px;border-radius:6px;border:1px solid #333;object-fit:cover;" onerror="this.style.display='none'">` : '';
}

function previewBlogCoverFromFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('blogCoverUrl').value = e.target.result;
    document.getElementById('blogCoverPreview').innerHTML =
      `<img src="${e.target.result}" style="height:80px;border-radius:6px;border:1px solid #333;object-fit:cover;">`;
  };
  reader.readAsDataURL(file);
}

// ── Save ──────────────────────────────────────────────────────────────────────

function saveBlog(event) {
  event.preventDefault();

  const id = document.getElementById('blogEditId').value;
  const isEdit = !!id;

  const title    = document.getElementById('blogTitle').value.trim();
  const slug     = document.getElementById('blogSlug').value.trim() || slugify(title);
  const category = document.getElementById('blogCategory').value.trim();
  const author   = document.getElementById('blogAuthor').value.trim() || 'InteriorCrew';
  const cover    = document.getElementById('blogCoverUrl').value.trim();
  const excerpt  = document.getElementById('blogExcerpt').value.trim();
  const content  = document.getElementById('blogContent').value.trim();
  const tagsRaw  = document.getElementById('blogTags').value;
  const tags     = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);
  const featured = document.getElementById('blogFeatured').checked;

  // Determine status: use button clicked OR radio selection
  const radioStatus = document.querySelector('input[name="blogStatus"]:checked')?.value || 'draft';
  const status = _blogSaveStatus || radioStatus;
  _blogSaveStatus = null;

  const now = new Date().toISOString();
  const blogs = getBlogs();

  if (isEdit) {
    const idx = blogs.findIndex(b => b.id === id);
    if (idx !== -1) {
      blogs[idx] = {
        ...blogs[idx], title, slug, category, author, cover, excerpt, content, tags, featured, status,
        publishedAt: status === 'published' ? (blogs[idx].publishedAt || now) : null,
        updatedAt: now
      };
    }
  } else {
    blogs.push({
      id: generateBlogId(),
      title, slug, category, author, cover, excerpt, content, tags, featured, status,
      publishedAt: status === 'published' ? now : null,
      createdAt: now,
      updatedAt: now
    });
  }

  saveBlogs(blogs);
  closeModal();
  loadBlogs();
  showBlogToast(isEdit
    ? (status === 'published' ? 'Post updated & published!' : 'Post saved as draft.')
    : (status === 'published' ? 'Post published successfully!' : 'Draft saved.')
  );
}

// ── Toggle Status / Featured ──────────────────────────────────────────────────

function toggleBlogStatus(id) {
  const blogs = getBlogs();
  const idx = blogs.findIndex(b => b.id === id);
  if (idx === -1) return;
  const now = new Date().toISOString();
  blogs[idx].status = blogs[idx].status === 'published' ? 'draft' : 'published';
  blogs[idx].publishedAt = blogs[idx].status === 'published' ? now : null;
  blogs[idx].updatedAt = now;
  saveBlogs(blogs);
  loadBlogs();
  showBlogToast(blogs[idx].status === 'published' ? 'Post published.' : 'Post moved to draft.');
}

function toggleBlogFeatured(id) {
  const blogs = getBlogs();
  const idx = blogs.findIndex(b => b.id === id);
  if (idx === -1) return;
  blogs[idx].featured = !blogs[idx].featured;
  blogs[idx].updatedAt = new Date().toISOString();
  saveBlogs(blogs);
  loadBlogs();
}

// ── Delete ────────────────────────────────────────────────────────────────────

function deleteBlog(id) {
  if (!confirm('Delete this blog post? This cannot be undone.')) return;
  saveBlogs(getBlogs().filter(b => b.id !== id));
  loadBlogs();
  showBlogToast('Post deleted.');
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function showBlogToast(msg) {
  let toast = document.getElementById('blogToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'blogToast';
    toast.style.cssText = 'position:fixed;bottom:30px;right:30px;background:#4CAF50;color:#fff;padding:14px 22px;border-radius:8px;font-size:14px;font-weight:600;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,0.4);transition:opacity 0.4s;';
    document.body.appendChild(toast);
  }
  toast.textContent = '✓ ' + msg;
  toast.style.opacity = '1';
  setTimeout(() => { toast.style.opacity = '0'; }, 2800);
}

console.log('✓ blogs.js loaded');

