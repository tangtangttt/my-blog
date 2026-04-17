/**
 * api.js - API请求模块
 * 负责获取文章数据
 */

const API = {
    // 数据文件路径
    dataUrl: 'data/posts.json',
    
    // 缓存数据
    cache: null,
    
    /**
     * 获取所有文章数据
     * @returns {Promise<Array>} 文章列表
     */
    async fetchPosts() {
        // 如果有缓存，直接返回
        if (this.cache) {
            return this.cache;
        }
        
        try {
            const response = await fetch(this.dataUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            this.cache = data.posts || [];
            return this.cache;
        } catch (error) {
            console.error('获取文章失败:', error);
            // 返回模拟数据用于演示
            return this.getMockData();
        }
    },
    
    /**
     * 获取单篇文章
     * @param {number|string} id - 文章ID
     * @returns {Promise<Object|null>} 文章对象
     */
    async fetchPostById(id) {
        const posts = await this.fetchPosts();
        return posts.find(post => post.id === parseInt(id)) || null;
    },
    
    /**
     * 根据标签筛选文章
     * @param {string} tag - 标签名
     * @returns {Promise<Array>} 筛选后的文章列表
     */
    async fetchPostsByTag(tag) {
        const posts = await this.fetchPosts();
        if (tag === 'all') return posts;
        return posts.filter(post => post.tags && post.tags.includes(tag));
    },
    
    /**
     * 分页获取文章
     * @param {number} page - 页码（从1开始）
     * @param {number} pageSize - 每页数量
     * @param {string} tag - 标签筛选
     * @returns {Promise<Object>} 分页数据
     */
    async fetchPostsPaginated(page = 1, pageSize = 6, tag = 'all') {
        let posts = await this.fetchPosts();
        
        // 标签筛选
        if (tag !== 'all') {
            posts = posts.filter(post => post.tags && post.tags.includes(tag));
        }
        
        // 按日期排序（最新的在前）
        posts.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        const total = posts.length;
        const totalPages = Math.ceil(total / pageSize);
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        const data = posts.slice(start, end);
        
        return {
            data,
            total,
            page,
            pageSize,
            totalPages,
            hasMore: page < totalPages
        };
    },
    
    /**
     * 获取所有标签及数量
     * @returns {Promise<Object>} 标签统计
     */
    async fetchTagsStats() {
        const posts = await this.fetchPosts();
        const stats = {
            all: posts.length
        };
        
        posts.forEach(post => {
            if (post.tags) {
                post.tags.forEach(tag => {
                    stats[tag] = (stats[tag] || 0) + 1;
                });
            }
        });
        
        return stats;
    },
    
    /**
     * 搜索文章
     * @param {string} keyword - 搜索关键词
     * @returns {Promise<Array>} 匹配的文章列表
     */
    async searchPosts(keyword) {
        if (!keyword || keyword.trim() === '') {
            return [];
        }
        
        const posts = await this.fetchPosts();
        const lowerKeyword = keyword.toLowerCase();
        
        return posts.filter(post => {
            return post.title.toLowerCase().includes(lowerKeyword) ||
                   post.summary.toLowerCase().includes(lowerKeyword) ||
                   (post.content && post.content.toLowerCase().includes(lowerKeyword));
        });
    },
    
    /**
     * 模拟数据（当数据文件不存在时使用）
     * @returns {Array} 模拟文章数据
     */
    getMockData() {
        return [
            {
                id: 1,
                title: '欢迎来到我的博客',
                summary: '这是我的第一篇博客文章，将会分享我对技术和生活的思考...',
                content: '# 欢迎来到我的博客\n\n很高兴能在这里与你相遇...',
                date: '2024-01-15',
                tags: ['生活', '思考'],
                coverImage: 'assets/images/posts/cover1.jpg',
                views: 1234
            },
            {
                id: 2,
                title: '前端开发趋势2024',
                summary: '2024年前端技术栈会有什么变化？让我们一起来探讨...',
                content: '# 前端开发趋势\n\n## AI 赋能开发...',
                date: '2024-01-10',
                tags: ['技术'],
                coverImage: 'assets/images/posts/cover2.jpg',
                views: 892
            },
            {
                id: 3,
                title: '如何保持学习和成长',
                summary: '在快速变化的IT行业，持续学习是每个开发者必备的能力...',
                content: '# 持续学习的重要性\n\n技术在不断演进...',
                date: '2024-01-05',
                tags: ['思考', '生活'],
                coverImage: 'assets/images/posts/cover3.jpg',
                views: 567
            }
        ];
    }
};