/**
 * main.js - 应用主入口
 * 初始化页面，绑定事件，控制整体逻辑
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', async () => {
    // 初始化主题
    initTheme();
    
    // 初始化导航栏
    initNavigation();
    
    // 初始化返回顶部按钮
    initBackToTop();
    
    // 根据当前页面执行不同的初始化
    const currentPage = getCurrentPage();
    
    if (currentPage === 'index') {
        await initHomePage();
    } else if (currentPage === 'post') {
        await initPostPage();
    }
});

/**
 * 获取当前页面类型
 */
function getCurrentPage() {
    const path = window.location.pathname;
    if (path.includes('post.html') || path.includes('文章详情页.html')) {
        return 'post';
    }
    return 'index';
}

/**
 * 初始化主题切换
 */
function initTheme() {
    // 获取存储的主题偏好
    const savedTheme = Utils.getStorage('theme', 'light');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = savedTheme === 'dark' || (savedTheme === 'auto' && prefersDark) ? 'dark' : 'light';
    
    applyTheme(theme);
    
    // 绑定主题切换按钮
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            applyTheme(newTheme);
            Utils.setStorage('theme', newTheme);
        });
    }
}

/**
 * 应用主题
 * @param {string} theme - 'light' 或 'dark'
 */
function applyTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }
}

/**
 * 初始化导航栏（移动端菜单）
 */
function initNavigation() {
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    
    if (mobileBtn && navMenu) {
        mobileBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            mobileBtn.classList.toggle('active');
        });
        
        // 点击链接后关闭菜单
        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                mobileBtn.classList.remove('active');
            });
        });
    }
}

/**
 * 初始化返回顶部按钮
 */
function initBackToTop() {
    const backBtn = document.getElementById('backToTop');
    if (!backBtn) return;
    
    window.addEventListener('scroll', Utils.throttle(() => {
        if (window.scrollY > 300) {
            backBtn.classList.add('show');
        } else {
            backBtn.classList.remove('show');
        }
    }, 100));
    
    backBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

/**
 * 初始化首页
 */
async function initHomePage() {
    let currentPage = 1;
    let currentTag = 'all';
    let isLoading = false;
    let hasMore = true;
    
    const articlesGrid = document.getElementById('articlesGrid');
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    
    // 加载标签统计并渲染筛选按钮
    const tagsStats = await API.fetchTagsStats();
    Render.renderFilterTags(tagsStats, currentTag);
    
    // 加载第一页文章
    await loadArticles();
    
    // 监听标签筛选事件
    window.addEventListener('filterChange', async (e) => {
        currentTag = e.detail.tag;
        currentPage = 1;
        hasMore = true;
        
        // 更新激活状态
        document.querySelectorAll('.tag-btn').forEach(btn => {
            if (btn.dataset.tag === currentTag) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        await loadArticles(true);
    });
    
    // 加载更多按钮
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', async () => {
            if (!isLoading && hasMore) {
                currentPage++;
                await loadArticles(false);
            }
        });
    }
    
    /**
     * 加载文章
     * @param {boolean} reset - 是否重置列表
     */
    async function loadArticles(reset = false) {
        if (isLoading) return;
        isLoading = true;
        
        if (reset) {
            Render.showLoading('articlesGrid');
        }
        
        try {
            const result = await API.fetchPostsPaginated(currentPage, 6, currentTag);
            
            if (reset) {
                Render.renderArticles(result.data, 'articlesGrid');
            } else {
                // 追加文章（需要修改render方法支持追加）
                appendArticles(result.data);
            }
            
            hasMore = result.hasMore;
            
            // 显示/隐藏加载更多按钮
            if (loadMoreBtn) {
                loadMoreBtn.style.display = hasMore ? 'block' : 'none';
            }
        } catch (error) {
            console.error('加载文章失败:', error);
            Utils.showToast('加载文章失败，请刷新重试', 'error');
        } finally {
            isLoading = false;
        }
    }
    
    /**
     * 追加文章到列表
     * @param {Array} posts - 新文章数据
     */
    function appendArticles(posts) {
        const container = document.getElementById('articlesGrid');
        if (!container) return;
        
        posts.forEach(post => {
            const cardHtml = Render.createArticleCard(post);
            container.insertAdjacentHTML('beforeend', cardHtml);
        });
        
        // 绑定新卡片点击事件
        container.querySelectorAll('.article-card:not([data-bound])').forEach(card => {
            card.setAttribute('data-bound', 'true');
            card.addEventListener('click', () => {
                const postId = card.dataset.id;
                window.location.href = `post.html?id=${postId}`;
            });
        });
    }
}

/**
 * 初始化文章详情页
 */
async function initPostPage() {
    // 获取文章ID
    const postId = Utils.getUrlParam('id');
    
    if (!postId) {
        Render.showLoading('postArticle');
        Render.renderPostDetail(null, 'postArticle');
        return;
    }
    
    try {
        Render.showLoading('postArticle');
        
        const post = await API.fetchPostById(postId);
        Render.renderPostDetail(post, 'postArticle');
        
        // 加载评论（示例数据）
        loadComments();
        
        // 绑定评论提交事件
        initCommentForm();
        
    } catch (error) {
        console.error('加载文章详情失败:', error);
        Utils.showToast('加载文章失败', 'error');
        Render.renderPostDetail(null, 'postArticle');
    }
}

/**
 * 加载评论（示例数据）
 */
function loadComments() {
    // 模拟评论数据
    const mockComments = [
        {
            author: '小明',
            content: '这篇文章写得真好！学到了很多。',
            date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        {
            author: '小红',
            content: '感谢分享，非常有用！',
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
        }
    ];
    
    Render.renderComments(mockComments, 'commentsList');
}

/**
 * 初始化评论表单
 */
function initCommentForm() {
    const submitBtn = document.querySelector('.comment-form .btn');
    const textarea = document.querySelector('.comment-form textarea');
    
    if (!submitBtn || !textarea) return;
    
    submitBtn.addEventListener('click', () => {
        const content = textarea.value.trim();
        if (!content) {
            Utils.showToast('请输入评论内容', 'error');
            return;
        }
        
        // 添加新评论
        const newComment = {
            author: '访客',
            content: content,
            date: new Date()
        };
        
        // 获取现有评论并添加
        const commentsList = document.getElementById('commentsList');
        const currentHtml = commentsList.innerHTML;
        
        const newCommentHtml = `
            <div class="comment-card">
                <div class="comment-author">${Utils.escapeHtml(newComment.author)}</div>
                <div class="comment-content">${Utils.escapeHtml(newComment.content)}</div>
                <div class="comment-time">刚刚</div>
            </div>
        `;
        
        if (commentsList.querySelector('.no-comments')) {
            commentsList.innerHTML = newCommentHtml;
        } else {
            commentsList.insertAdjacentHTML('afterbegin', newCommentHtml);
        }
        
        // 清空输入框
        textarea.value = '';
        Utils.showToast('评论发表成功！', 'success');
    });
}