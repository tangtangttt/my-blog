/**
 * render.js - 渲染模块
 * 负责动态生成页面内容
 */

const Render = {
    /**
     * 渲染文章卡片列表
     * @param {Array} posts - 文章数据数组
     * @param {string} containerId - 容器元素ID
     */
    renderArticles(posts, containerId = 'articlesGrid') {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        if (!posts || posts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>暂无文章</p>
                </div>
            `;
            return;
        }
        
        const html = posts.map(post => this.createArticleCard(post)).join('');
        container.innerHTML = html;
        
        // 绑定卡片点击事件
        document.querySelectorAll('.article-card').forEach(card => {
            card.addEventListener('click', () => {
                const postId = card.dataset.id;
                window.location.href = `post.html?id=${postId}`;
            });
        });
    },
    
    /**
     * 创建单篇文章卡片HTML
     * @param {Object} post - 文章对象
     * @returns {string} HTML字符串
     */
    createArticleCard(post) {
        const coverImage = post.coverImage || 'assets/images/default-cover.jpg';
        const date = Utils.formatDate(post.date, 'YYYY年MM月DD日');
        const tagsHtml = post.tags.map(tag => 
            `<span class="tag">${Utils.escapeHtml(tag)}</span>`
        ).join('');
        
        return `
            <article class="article-card" data-id="${post.id}">
                <img src="${coverImage}" alt="${Utils.escapeHtml(post.title)}" class="article-cover" 
                     onerror="this.src='assets/images/default-cover.jpg'">
                <div class="article-content">
                    <div class="article-tags">
                        ${tagsHtml}
                    </div>
                    <h3 class="article-title">${Utils.escapeHtml(post.title)}</h3>
                    <p class="article-excerpt">${Utils.escapeHtml(Utils.truncate(post.summary, 100))}</p>
                    <div class="article-meta">
                        <span>📅 ${date}</span>
                        <span>👁️ ${post.views || 0} 阅读</span>
                    </div>
                </div>
            </article>
        `;
    },
    
    /**
     * 渲染文章详情页
     * @param {Object} post - 文章对象
     * @param {string} containerId - 容器元素ID
     */
    renderPostDetail(post, containerId = 'postArticle') {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        if (!post) {
            container.innerHTML = `
                <div class="error-state">
                    <h2>文章不存在</h2>
                    <p>抱歉，您访问的文章不存在或已被删除。</p>
                    <a href="index.html" class="btn btn-primary">返回首页</a>
                </div>
            `;
            return;
        }
        
        const date = Utils.formatDate(post.date, 'YYYY年MM月DD日');
        const tagsHtml = post.tags.map(tag => 
            `<span class="tag">${Utils.escapeHtml(tag)}</span>`
        ).join('');
        
        // 简单处理markdown（实际项目可使用marked.js等库）
        const contentHtml = this.parseMarkdown(post.content || '');
        
        const html = `
            <header class="post-header">
                <h1 class="post-title">${Utils.escapeHtml(post.title)}</h1>
                <div class="post-meta">
                    <span>📅 ${date}</span>
                    <span>👁️ ${post.views || 0} 阅读</span>
                    <div class="article-tags">${tagsHtml}</div>
                </div>
            </header>
            ${post.coverImage ? `<img src="${post.coverImage}" alt="${Utils.escapeHtml(post.title)}" class="post-cover">` : ''}
            <div class="post-content">
                ${contentHtml}
            </div>
        `;
        
        container.innerHTML = html;
        
        // 更新页面标题
        document.title = `${post.title} | 墨言博客`;
    },
    
    /**
     * 简单解析Markdown（可扩展）
     * @param {string} markdown - Markdown文本
     * @returns {string} HTML字符串
     */
    parseMarkdown(markdown) {
        if (!markdown) return '';
        
        let html = Utils.escapeHtml(markdown);
        
        // 处理标题
        html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');
        html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
        html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
        
        // 处理粗体和斜体
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        // 处理链接
        html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');
        
        // 处理图片
        html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1">');
        
        // 处理代码块
        html = html.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>');
        html = html.replace(/`(.*?)`/g, '<code>$1</code>');
        
        // 处理段落
        html = html.split('\n\n').map(para => {
            if (para.startsWith('<h') || para.startsWith('<pre') || para.startsWith('<ul') || para.startsWith('<ol')) {
                return para;
            }
            return `<p>${para}</p>`;
        }).join('');
        
        // 处理换行
        html = html.replace(/\n/g, '<br>');
        
        return html;
    },
    
    /**
     * 渲染标签筛选按钮
     * @param {Object} tagsStats - 标签统计对象
     * @param {string} activeTag - 当前激活的标签
     */
    renderFilterTags(tagsStats, activeTag = 'all') {
        const container = document.querySelector('.filter-tags');
        if (!container) return;
        
        const tags = Object.keys(tagsStats);
        const html = tags.map(tag => `
            <button class="tag-btn ${activeTag === tag ? 'active' : ''}" data-tag="${tag}">
                ${tag === 'all' ? '全部' : tag} (${tagsStats[tag]})
            </button>
        `).join('');
        
        container.innerHTML = html;
        
        // 绑定筛选事件
        container.querySelectorAll('.tag-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tag = btn.dataset.tag;
                // 触发自定义事件，由main.js处理
                window.dispatchEvent(new CustomEvent('filterChange', { detail: { tag } }));
            });
        });
    },
    
    /**
     * 渲染评论列表
     * @param {Array} comments - 评论数据
     * @param {string} containerId - 容器元素ID
     */
    renderComments(comments, containerId = 'commentsList') {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        if (!comments || comments.length === 0) {
            container.innerHTML = '<p class="no-comments">暂无评论，快来抢沙发吧~</p>';
            return;
        }
        
        const html = comments.map(comment => `
            <div class="comment-card">
                <div class="comment-author">${Utils.escapeHtml(comment.author)}</div>
                <div class="comment-content">${Utils.escapeHtml(comment.content)}</div>
                <div class="comment-time">${Utils.timeAgo(comment.date)}</div>
            </div>
        `).join('');
        
        container.innerHTML = html;
    },
    
    /**
     * 显示加载状态
     * @param {string} containerId - 容器元素ID
     */
    showLoading(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `
                <div class="loading-spinner">
                    <div class="spinner"></div>
                    <p>加载中...</p>
                </div>
            `;
        }
    },
    
    /**
     * 隐藏加载状态（由实际渲染内容覆盖）
     */
    hideLoading() {
        // 实际渲染时会覆盖加载状态
    }
};