-- star_knot.sql


-- 1. 用户表
create table user (
    id int primary key auto_increment comment '用户ID',
    username varchar(20) unique not null comment '用户名',
    password varchar(255) not null comment '密码',
    avatar varchar(255) comment '头像',
    nickname varchar(20) comment '昵称',
    email varchar(30) unique comment '邮箱',
    age int comment '年龄',
    gender int default 2 comment '性别(0:女, 1:男, 2:保密)',
    create_time datetime default current_timestamp comment '创建时间',
    update_time datetime comment '更新时间'
)comment '用户表';
