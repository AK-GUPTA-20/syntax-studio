import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  Save,
  AlertCircle,
  Clock,
  User,
} from 'lucide-react';
import ImageUploader from '../ImageUploader';
import {
  Badge,
  Button,
  DataTable,
  Input,
  Modal,
  Select,
  Switch,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  Textarea,
  useToast,
} from '../ui';

function renderStructuredPreview(content = '') {
  const lines = String(content).split('\n');
  const blocks = [];
  let inCode = false;
  let codeLines = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
      blocks.push(
        <pre
          key={`code-${idx}`}
          className="p-3.5 rounded-xl bg-slate-900 text-slate-100 dark:bg-[#0B0F14] dark:text-[#E8EDF2] border border-border font-mono text-xs overflow-x-auto my-3"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    const trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4 key={`h4-${idx}`} className="font-display text-base font-bold text-ink mt-4 mb-1.5">
          {trimmed.slice(4)}
        </h4>
      );
    } else if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3 key={`h3-${idx}`} className="font-display text-lg font-bold text-ink mt-5 mb-2">
          {trimmed.slice(3)}
        </h3>
      );
    } else if (trimmed.startsWith('# ')) {
      blocks.push(
        <h2 key={`h2-${idx}`} className="font-display text-xl font-bold text-ink mt-5 mb-2">
          {trimmed.slice(2)}
        </h2>
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      blocks.push(
        <li key={`li-${idx}`} className="ml-5 list-disc text-sm text-ink-muted leading-relaxed">
          {trimmed.slice(2)}
        </li>
      );
    } else {
      blocks.push(
        <p key={`p-${idx}`} className="text-sm text-ink-muted leading-relaxed my-2">
          {trimmed}
        </p>
      );
    }
  });

  if (inCode && codeLines.length > 0) {
    blocks.push(
      <pre
        key="code-tail"
        className="p-3.5 rounded-xl bg-slate-900 text-slate-100 dark:bg-[#0B0F14] dark:text-[#E8EDF2] border border-border font-mono text-xs overflow-x-auto my-3"
      >
        <code>{codeLines.join('\n')}</code>
      </pre>
    );
  }

  return blocks;
}

export default function AdminBlogManager({
  blogPosts = [],
  token,
  onSavePost,
  onDeletePost,
  showToast,
  loading = false,
  autoOpenCreate = false,
  onAutoOpenHandled,
}) {
  const toast = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [currentPost, setCurrentPost] = useState(null);
  const [tagInput, setTagInput] = useState('');
  const [editorTab, setEditorTab] = useState('write');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const notify = (msg, variant = 'info') => {
    if (showToast) {
      showToast(msg, variant);
    } else {
      toast[variant]?.(msg) || toast(msg);
    }
  };

  const handleStartCreate = () => {
    setCurrentPost({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      author: 'Akshat Gupta',
      coverImage: '',
      tags: ['Engineering', 'System Design'],
      published: true,
      readTime: '5 min read',
    });
    setTagInput('');
    setFormError('');
    setEditorTab('write');
    setIsEditing(true);
  };

  useEffect(() => {
    if (autoOpenCreate) {
      handleStartCreate();
      onAutoOpenHandled?.();
    }
  }, [autoOpenCreate, onAutoOpenHandled]);

  const handleStartEdit = (post) => {
    setCurrentPost({
      ...post,
      tags: Array.isArray(post.tags) ? [...post.tags] : [],
    });
    setTagInput('');
    setFormError('');
    setEditorTab('write');
    setIsEditing(true);
  };

  const handleAddTag = (e) => {
    if (e) e.preventDefault();
    if (!tagInput.trim() || !currentPost) return;
    const cleanTag = tagInput.trim().replace(/^#/, '');
    if (cleanTag && !currentPost.tags?.includes(cleanTag)) {
      setCurrentPost({
        ...currentPost,
        tags: [...(currentPost.tags || []), cleanTag],
      });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove) => {
    setCurrentPost({
      ...currentPost,
      tags: (currentPost.tags || []).filter((t) => t !== tagToRemove),
    });
  };

  const autoGenerateSlug = (title) => {
    return (title || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 80);
  };

  const handleTitleChange = (e) => {
    const val = e.target.value;
    if (!currentPost.id || currentPost.slug === autoGenerateSlug(currentPost.title)) {
      setCurrentPost({
        ...currentPost,
        title: val,
        slug: autoGenerateSlug(val),
      });
    } else {
      setCurrentPost({ ...currentPost, title: val });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const title = currentPost.title?.trim() || '';
    const slug = currentPost.slug?.trim() || '';
    const content = currentPost.content?.trim() || '';
    const excerpt = currentPost.excerpt?.trim() || '';

    if (!title || !slug || !content) {
      const msg = 'Please fill in title, slug, and article content.';
      setFormError(msg);
      notify(msg, 'warning');
      return;
    }
    if (currentPost.published !== false) {
      if (content.length < 200 || (content.length < 350 && content.endsWith('...'))) {
        const msg = 'Published articles require complete technical content (at least 200 characters).';
        setFormError(msg);
        notify(msg, 'warning');
        return;
      }
      if (excerpt.length < 20) {
        const msg = 'Please provide a descriptive excerpt (at least 20 characters) before publishing.';
        setFormError(msg);
        notify(msg, 'warning');
        return;
      }
    }

    setSaving(true);
    try {
      await onSavePost(currentPost);
      setIsEditing(false);
    } catch (err) {
      setFormError(err?.message || 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = (post) => {
    const nextPublished = post.published === false;
    const content = post.content?.trim() || '';
    const excerpt = post.excerpt?.trim() || '';
    if (nextPublished && (content.length < 200 || excerpt.length < 20)) {
      notify('Cannot publish an incomplete article: add excerpt and full content first.', 'warning');
      return;
    }
    onSavePost({ ...post, published: nextPublished });
  };

  const filters = useMemo(
    () => [
      {
        key: 'status',
        label: 'Status',
        options: [
          { label: 'Published', value: 'published' },
          { label: 'Draft', value: 'draft' },
        ],
        match: (post, val) => {
          const isPub = post.published !== false;
          return val === 'published' ? isPub : !isPub;
        },
      },
    ],
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'title',
        header: 'Article',
        sortable: true,
        render: (post) => (
          <div className="flex items-center gap-3 min-w-0">
            {post.coverImage ? (
              <img
                src={post.coverImage}
                alt=""
                width={44}
                height={44}
                loading="lazy"
                decoding="async"
                className="w-11 h-11 rounded-lg object-cover border border-border shrink-0 hidden sm:block"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-lg bg-canvas-subtle border border-border hidden sm:flex items-center justify-center text-ink-subtle shrink-0"
                aria-hidden="true"
              >
                <BookOpen className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-semibold text-ink truncate max-w-[260px]">{post.title}</div>
              <div className="text-xs font-mono text-ink-muted truncate max-w-[260px]">
                /blog/{post.slug}
              </div>
            </div>
          </div>
        ),
      },
      {
        key: 'author',
        header: 'Author',
        sortable: true,
        render: (post) => (
          <span className="text-xs font-medium text-ink">{post.author || 'Akshat Gupta'}</span>
        ),
      },
      {
        key: 'readTime',
        header: 'Read Time',
        sortable: true,
        render: (post) => (
          <span className="text-xs font-mono text-ink-muted">{post.readTime || '5 min read'}</span>
        ),
      },
      {
        key: 'published',
        header: 'Visibility',
        sortable: true,
        render: (post) => {
          const isPub = post.published !== false;
          return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePublished(post);
              }}
              aria-label={`Toggle publish status for ${post.title} (currently ${isPub ? 'Published' : 'Draft'})`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium transition-colors ${
                isPub
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-[#6FCF97]/15 dark:text-[#6FCF97] dark:border-[#6FCF97]/30 dark:hover:bg-[#6FCF97]/25'
                  : 'bg-canvas-subtle text-ink-muted border-border hover:text-ink'
              }`}
            >
              {isPub ? (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isPub ? 'Published' : 'Draft'}</span>
            </button>
          );
        },
      },
      {
        key: 'createdAt',
        header: 'Created',
        sortable: true,
        sortType: 'date',
        render: (post) => (
          <span className="text-xs font-mono text-ink-muted whitespace-nowrap">
            {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'N/A'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        searchable: false,
        render: (post) => (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            <a
              href={`/blog/${post.slug}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Preview article ${post.title}`}
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-border bg-surface text-ink-muted hover:text-emerald-700 hover:border-emerald-300 dark:hover:text-[#5FC8C8] dark:hover:border-[#5FC8C8]/50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => handleStartEdit(post)}
              aria-label={`Edit article ${post.title}`}
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-border bg-surface text-ink-muted hover:text-emerald-700 hover:border-emerald-300 dark:hover:text-[#5FC8C8] dark:hover:border-[#5FC8C8]/50 transition-colors"
            >
              <Edit className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDeletePost?.(post.id || post.slug, post.title)}
              aria-label={`Delete article ${post.title}`}
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-border bg-surface text-red-700 hover:bg-red-50 hover:border-red-300 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 dark:hover:border-[#EF6E6E]/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ),
      },
    ],
    [onDeletePost]
  );

  const publishedCount = useMemo(
    () => blogPosts.filter((p) => p.published !== false).length,
    [blogPosts]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
              Blog &amp; Technical Case Studies
            </h2>
            <Badge variant="emerald" size="sm" mono>
              {publishedCount} Published / {blogPosts.length} Total
            </Badge>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Author, preview, and publish engineering dispatches and architecture deep dives.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleStartCreate}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          New Article
        </Button>
      </div>

      {/* Editorial DataTable */}
      <DataTable
        data={blogPosts}
        columns={columns}
        keyField={(row, idx) => row.id || row.slug || idx}
        caption="Blog dispatches table"
        searchable
        searchPlaceholder="Search articles by title, slug, or author..."
        searchKeys={['title', 'slug', 'author', 'excerpt']}
        filters={filters}
        defaultSort={{ key: 'createdAt', direction: 'descending' }}
        pageSize={10}
        loading={loading && blogPosts.length === 0}
        onRowClick={handleStartEdit}
        emptyState={{
          icon: BookOpen,
          title: 'No articles found',
          description: 'Create your first technical dispatch or adjust active search filters.',
          action: { label: 'New Article', onClick: handleStartCreate },
        }}
        mobileCardRender={(post) => {
          const isPub = post.published !== false;
          return (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display font-semibold text-ink text-base truncate">
                    {post.title}
                  </h3>
                  <p className="text-xs font-mono text-ink-muted truncate">/blog/{post.slug}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleTogglePublished(post)}
                  aria-label={`Toggle publish status for ${post.title}`}
                >
                  <Badge variant={isPub ? 'emerald' : 'neutral'} size="sm" dot>
                    {isPub ? 'Published' : 'Draft'}
                  </Badge>
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{post.author || 'Akshat Gupta'}</span>
                <span className="font-mono">{post.readTime || '5 min read'}</span>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  as="a"
                  href={`/blog/${post.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  variant="ghost"
                  size="xs"
                  aria-label={`Preview article ${post.title}`}
                >
                  Preview
                </Button>
                <Button variant="outline" size="xs" onClick={() => handleStartEdit(post)}>
                  Edit
                </Button>
                <Button
                  variant="danger-outline"
                  size="xs"
                  aria-label={`Delete article ${post.title}`}
                  onClick={() => onDeletePost?.(post.id || post.slug, post.title)}
                >
                  Delete
                </Button>
              </div>
            </div>
          );
        }}
      />

      {/* Create / Edit Modal with Structured Preview */}
      <Modal
        open={Boolean(isEditing && currentPost)}
        onClose={() => setIsEditing(false)}
        title={currentPost?.id ? 'Edit Article Dispatch' : 'Author New Dispatch'}
        description="Write markdown content, attach a cover image, and preview layout before saving."
        size="xl"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="blog-editor-form"
              variant="primary"
              size="sm"
              loading={saving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Save Article
            </Button>
          </>
        }
      >
        {currentPost && (
          <form id="blog-editor-form" onSubmit={handleSubmit} className="space-y-5">
            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <Tabs value={editorTab} onValueChange={setEditorTab} ariaLabel="Article editor mode">
              <TabList>
                <Tab value="write">Write &amp; Metadata</Tab>
                <Tab value="preview">Structured Preview</Tab>
              </TabList>

              <TabPanel value="write" className="mt-5 space-y-5">
                {/* Cover Image */}
                <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                  <ImageUploader
                    label="Cover Image (ImageKit Cloud Upload)"
                    currentImageUrl={currentPost.coverImage}
                    folder="/syntax-studio/blog"
                    token={token}
                    onUploadComplete={(url) => {
                      setCurrentPost({ ...currentPost, coverImage: url });
                      if (url) notify('Cover image uploaded to ImageKit!', 'success');
                    }}
                  />
                  <Input
                    label="Or Direct Cover Image URL"
                    type="text"
                    placeholder="https://ik.imagekit.io/..."
                    value={currentPost.coverImage || ''}
                    onChange={(e) =>
                      setCurrentPost({ ...currentPost, coverImage: e.target.value })
                    }
                  />
                </div>

                {/* Title & Slug */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Article Title"
                    required
                    value={currentPost.title}
                    onChange={handleTitleChange}
                    placeholder="e.g. Architecting Distributed Message Queues"
                  />
                  <Input
                    label="URL Slug"
                    required
                    value={currentPost.slug}
                    onChange={(e) =>
                      setCurrentPost({
                        ...currentPost,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      })
                    }
                    placeholder="architecting-distributed-queues"
                  />
                </div>

                {/* Author & Read Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="Author"
                    required
                    value={currentPost.author || 'Akshat Gupta'}
                    onChange={(e) => setCurrentPost({ ...currentPost, author: e.target.value })}
                    options={[
                      {
                        label: 'Akshat Gupta (Lead Backend Architect)',
                        value: 'Akshat Gupta',
                      },
                      {
                        label: 'Vasu Singhal (Lead Full-Stack / UI-UX)',
                        value: 'Vasu Singhal',
                      },
                      {
                        label: 'Syntax Studio Engineering Team',
                        value: 'Syntax Studio Engineering Team',
                      },
                    ]}
                  />
                  <Input
                    label="Read Time"
                    type="text"
                    value={currentPost.readTime || ''}
                    onChange={(e) =>
                      setCurrentPost({ ...currentPost, readTime: e.target.value })
                    }
                    placeholder="e.g. 6 min read"
                  />
                </div>

                {/* Excerpt */}
                <Textarea
                  label="Excerpt / Meta Summary"
                  hint="Minimum 20 characters required when publishing."
                  rows={2}
                  value={currentPost.excerpt || ''}
                  onChange={(e) =>
                    setCurrentPost({ ...currentPost, excerpt: e.target.value })
                  }
                  placeholder="Brief summary appearing on cards and meta descriptions..."
                />

                {/* Tags */}
                <div className="space-y-2">
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input
                        label="Tags"
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleAddTag(e);
                          }
                        }}
                        placeholder="Type tag (e.g. Redis, WebSockets)"
                      />
                    </div>
                    <Button type="button" variant="outline" size="md" onClick={handleAddTag}>
                      + Add Tag
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(currentPost.tags || []).map((t) => (
                      <Badge key={t} variant="emerald" size="md" mono>
                        #{t}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(t)}
                          aria-label={`Remove tag ${t}`}
                          className="ml-1 text-emerald-900 dark:text-[#6FCF97] hover:text-red-700 dark:hover:text-[#EF6E6E] font-bold"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Content Body */}
                <Textarea
                  label="Article Body (Markdown Supported)"
                  required
                  hint={`${(currentPost.content || '').trim().length} characters (200+ required to publish)`}
                  rows={10}
                  value={currentPost.content || ''}
                  onChange={(e) =>
                    setCurrentPost({ ...currentPost, content: e.target.value })
                  }
                  className="font-mono text-xs"
                  placeholder="Write article paragraphs, headings with ## or ###, and ``` code snippets..."
                />

                {/* Published Toggle */}
                <div className="p-4 rounded-xl bg-canvas-subtle border border-border">
                  <Switch
                    checked={currentPost.published !== false}
                    onCheckedChange={(checked) =>
                      setCurrentPost({ ...currentPost, published: checked })
                    }
                    label="Publish on public /blog"
                    description={
                      currentPost.published !== false
                        ? 'Live and visible to visitors once saved.'
                        : 'Saved as a private draft (admin only).'
                    }
                  />
                </div>
              </TabPanel>

              <TabPanel value="preview" className="mt-5">
                <article className="rounded-2xl border border-border bg-surface p-6 space-y-5">
                  {currentPost.coverImage && (
                    <div className="rounded-xl overflow-hidden border border-border aspect-[16/7] bg-canvas-subtle">
                      <img
                        src={currentPost.coverImage}
                        alt={currentPost.title || 'Article cover preview'}
                        width={760}
                        height={330}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={currentPost.published !== false ? 'emerald' : 'neutral'} dot>
                      {currentPost.published !== false ? 'Published' : 'Draft'}
                    </Badge>
                    {(currentPost.tags || []).map((tag) => (
                      <Badge key={tag} variant="outline" mono>
                        #{tag}
                      </Badge>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <h2 className="font-display text-2xl font-bold text-ink">
                      {currentPost.title || 'Untitled Dispatch'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5" aria-hidden="true" />
                        {currentPost.author || 'Akshat Gupta'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {currentPost.readTime || '5 min read'}
                      </span>
                    </div>
                  </div>

                  {currentPost.excerpt && (
                    <p className="text-sm font-medium text-ink-muted border-l-2 border-emerald-500 dark:border-[#E8A33D] pl-3.5">
                      {currentPost.excerpt}
                    </p>
                  )}

                  <div className="pt-3 border-t border-border">
                    {currentPost.content?.trim() ? (
                      renderStructuredPreview(currentPost.content)
                    ) : (
                      <p className="text-sm text-ink-subtle italic">
                        Start writing in the Write &amp; Metadata tab to see a structured preview.
                      </p>
                    )}
                  </div>
                </article>
              </TabPanel>
            </Tabs>
          </form>
        )}
      </Modal>
    </div>
  );
}
